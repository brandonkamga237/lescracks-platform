package com.brandonkamga.lescracks.course.infra.persistence;

import com.brandonkamga.lescracks.course.domain.model.DueRef;
import com.brandonkamga.lescracks.course.domain.model.ReviewSchedule;
import com.brandonkamga.lescracks.course.domain.port.ReviewStore;

import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Component;

import java.time.Duration;
import java.time.Instant;
import java.util.List;

import static com.brandonkamga.lescracks.shared.persistence.JdbcValues.at;

@Component
class JdbcReviewStore implements ReviewStore {

    private static final Integer[] DAYS = java.util.Arrays.stream(ReviewSchedule.DAYS).boxed().toArray(Integer[]::new);

    private final JdbcClient jdbc;

    JdbcReviewStore(JdbcClient jdbc) {
        this.jdbc = jdbc;
    }

    @Override
    public void noteLessonAnswer(Long accountId, Long questionId, boolean correct, Instant now) {
        jdbc.sql("""
                INSERT INTO member_questions (account_id, question_id, box, due_at, attempts, updated_at)
                VALUES (:account, :question, 1, :due, 1, :now)
                ON CONFLICT (account_id, question_id) DO UPDATE SET
                    attempts = member_questions.attempts + 1,
                    box = CASE WHEN CAST(:correct AS boolean) THEN member_questions.box ELSE 1 END,
                    due_at = CASE WHEN CAST(:correct AS boolean) THEN member_questions.due_at ELSE EXCLUDED.due_at END,
                    updated_at = EXCLUDED.updated_at""")
                .param("account", accountId).param("question", questionId).param("correct", correct)
                .param("due", at(now.plus(Duration.ofDays(ReviewSchedule.daysIn(1))))).param("now", at(now)).update();
    }

    @Override
    public void noteReviewAnswer(Long accountId, Long questionId, boolean correct, Instant now) {
        jdbc.sql("""
                UPDATE member_questions m
                SET box = n.box,
                    due_at = CAST(:now AS timestamptz) + (CAST(:days AS integer[]))[n.box] * INTERVAL '1 day',
                    attempts = m.attempts + 1,
                    updated_at = :now
                FROM (SELECT CASE WHEN CAST(:correct AS boolean) THEN LEAST(box + 1, :last) ELSE 1 END AS box
                      FROM member_questions WHERE account_id = :account AND question_id = :question) n
                WHERE m.account_id = :account AND m.question_id = :question""")
                .param("account", accountId).param("question", questionId).param("correct", correct)
                .param("days", DAYS).param("last", DAYS.length).param("now", at(now)).update();
    }

    @Override
    public long countDue(Long accountId, Instant now) {
        return jdbc.sql("""
                SELECT count(*) FROM member_questions m
                JOIN course_questions q ON q.id = m.question_id JOIN course_lessons l ON l.id = q.lesson_id JOIN courses c ON c.id = l.course_id
                WHERE m.account_id = :account AND m.due_at <= :now AND c.status = 'PUBLISHED'""")
                .param("account", accountId).param("now", at(now)).query(Long.class).single();
    }

    @Override
    public List<DueRef> due(Long accountId, Instant now, int limit) {
        return jdbc.sql("""
                SELECT q.id, c.slug AS course_slug, c.title AS course_title, l.slug AS lesson_slug, l.title AS lesson_title, m.box
                FROM member_questions m
                JOIN course_questions q ON q.id = m.question_id JOIN course_lessons l ON l.id = q.lesson_id JOIN courses c ON c.id = l.course_id
                WHERE m.account_id = :account AND m.due_at <= :now AND c.status = 'PUBLISHED'
                ORDER BY m.due_at, q.id LIMIT :limit""")
                .param("account", accountId).param("now", at(now)).param("limit", limit)
                .query((row, number) -> new DueRef(row.getLong("id"), row.getString("course_slug"), row.getString("course_title"),
                        row.getString("lesson_slug"), row.getString("lesson_title"), row.getInt("box")))
                .list();
    }
}
