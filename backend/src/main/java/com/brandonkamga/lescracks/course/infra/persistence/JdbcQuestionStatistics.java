package com.brandonkamga.lescracks.course.infra.persistence;

import com.brandonkamga.lescracks.course.domain.model.LessonFigures;
import com.brandonkamga.lescracks.course.domain.model.QuestionFigures;
import com.brandonkamga.lescracks.course.domain.port.QuestionStatistics;

import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Component;

import java.util.List;

@Component
class JdbcQuestionStatistics implements QuestionStatistics {

    private final JdbcClient jdbc;

    JdbcQuestionStatistics(JdbcClient jdbc) {
        this.jdbc = jdbc;
    }

    @Override
    public List<LessonFigures> lessons(Long courseId) {
        // A member started a lesson by answering one of its questions or by finishing it; they got to the end by
        // finishing it, or by having answered each of its questions right once.
        return jdbc.sql("""
                        WITH asked AS (
                            SELECT q.lesson_id, count(*) AS n
                            FROM course_questions q JOIN course_lessons l ON l.id = q.lesson_id
                            WHERE l.course_id = :course GROUP BY q.lesson_id),
                        solved AS (
                            SELECT q.lesson_id, a.account_id, count(DISTINCT a.question_id) AS n
                            FROM question_attempts a
                                JOIN course_questions q ON q.id = a.question_id
                                JOIN course_lessons l ON l.id = q.lesson_id
                            WHERE l.course_id = :course AND a.correct GROUP BY q.lesson_id, a.account_id),
                        members AS (
                            SELECT q.lesson_id, a.account_id
                            FROM question_attempts a
                                JOIN course_questions q ON q.id = a.question_id
                                JOIN course_lessons l ON l.id = q.lesson_id
                            WHERE l.course_id = :course
                            UNION
                            SELECT c.lesson_id, c.account_id
                            FROM lesson_completions c JOIN course_lessons l ON l.id = c.lesson_id
                            WHERE l.course_id = :course)
                        SELECT l.id AS lesson_id,
                               count(m.account_id) AS started,
                               count(m.account_id) FILTER (WHERE EXISTS (SELECT 1 FROM lesson_completions c WHERE c.lesson_id = l.id AND c.account_id = m.account_id)
                                                           OR (coalesce(k.n, 0) > 0 AND coalesce(s.n, 0) >= k.n)) AS finished
                        FROM course_lessons l
                            LEFT JOIN members m ON m.lesson_id = l.id
                            LEFT JOIN asked k ON k.lesson_id = l.id
                            LEFT JOIN solved s ON s.lesson_id = l.id AND s.account_id = m.account_id
                        WHERE l.course_id = :course
                        GROUP BY l.id, l.position
                        ORDER BY l.position, l.id""")
                .param("course", courseId)
                .query((row, number) -> new LessonFigures(row.getLong("lesson_id"), row.getInt("started"), row.getInt("finished"))).list();
    }

    @Override
    public Reach reach(Long courseId) {
        // A lesson with questions is done when each was answered right once, one without when the member finished it.
        return jdbc.sql("""
                        WITH held AS (
                            SELECT l.id, (SELECT count(*) FROM course_questions q WHERE q.lesson_id = l.id) AS asked
                            FROM course_lessons l WHERE l.course_id = :course),
                        solved AS (
                            SELECT h.id AS lesson_id, a.account_id, h.asked, count(DISTINCT a.question_id) FILTER (WHERE a.correct) AS n
                            FROM held h JOIN course_questions q ON q.lesson_id = h.id JOIN question_attempts a ON a.question_id = q.id
                            GROUP BY h.id, a.account_id, h.asked),
                        steps AS (
                            SELECT account_id, lesson_id, n >= asked AS done FROM solved
                            UNION ALL
                            SELECT c.account_id, c.lesson_id, TRUE FROM lesson_completions c JOIN held h ON h.id = c.lesson_id WHERE h.asked = 0),
                        members AS (SELECT account_id, count(*) FILTER (WHERE done) AS lessons FROM steps GROUP BY account_id)
                        SELECT count(*) AS started, count(*) FILTER (WHERE lessons = (SELECT count(*) FROM held)) AS finished FROM members""")
                .param("course", courseId).query((row, number) -> new Reach(row.getInt("started"), row.getInt("finished"))).single();
    }

    @Override
    public List<QuestionFigures> questions(Long courseId) {
        return jdbc.sql("""
                        WITH first_try AS (
                            SELECT DISTINCT ON (a.account_id, a.question_id) a.question_id, a.correct, a.choices
                            FROM question_attempts a
                                JOIN course_questions q ON q.id = a.question_id
                                JOIN course_lessons l ON l.id = q.lesson_id
                            WHERE l.course_id = :course
                            ORDER BY a.account_id, a.question_id, a.created_at, a.id),
                        tries AS (
                            SELECT question_id, count(*) AS members, count(*) FILTER (WHERE correct) AS right_first
                            FROM first_try GROUP BY question_id),
                        wrong AS (
                            SELECT f.question_id, o AS option_index, count(*) AS members
                            FROM first_try f, unnest(f.choices) AS o
                            WHERE NOT f.correct GROUP BY f.question_id, o),
                        top_wrong AS (
                            SELECT DISTINCT ON (question_id) question_id, option_index, members
                            FROM wrong ORDER BY question_id, members DESC, option_index),
                        reported AS (
                            SELECT r.question_id, count(*) AS n
                            FROM question_reports r
                                JOIN course_questions q ON q.id = r.question_id
                                JOIN course_lessons l ON l.id = q.lesson_id
                            WHERE l.course_id = :course GROUP BY r.question_id)
                        SELECT q.id, coalesce(t.members, 0) AS members, coalesce(t.right_first, 0) AS right_first,
                               w.option_index, coalesce(w.members, 0) AS wrong_members, coalesce(r.n, 0) AS reports
                        FROM course_questions q
                            JOIN course_lessons l ON l.id = q.lesson_id
                            LEFT JOIN tries t ON t.question_id = q.id
                            LEFT JOIN top_wrong w ON w.question_id = q.id
                            LEFT JOIN reported r ON r.question_id = q.id
                        WHERE l.course_id = :course AND (t.question_id IS NOT NULL OR r.question_id IS NOT NULL)
                        ORDER BY l.position, q.position, q.id""")
                .param("course", courseId)
                .query((row, number) -> new QuestionFigures(row.getLong("id"), row.getInt("members"), row.getInt("right_first"),
                        (Integer) row.getObject("option_index"), row.getInt("wrong_members"), row.getInt("reports"))).list();
    }
}
