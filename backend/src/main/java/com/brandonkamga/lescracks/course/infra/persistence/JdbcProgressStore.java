package com.brandonkamga.lescracks.course.infra.persistence;

import com.brandonkamga.lescracks.course.domain.model.LessonProgress;
import com.brandonkamga.lescracks.course.domain.model.QuestionAttempt;
import com.brandonkamga.lescracks.course.domain.port.ProgressStore;

import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Component;

import java.time.Instant;
import java.util.Collection;
import java.util.HashSet;
import java.util.List;
import java.util.Set;

import static com.brandonkamga.lescracks.shared.persistence.JdbcValues.at;

@Component
class JdbcProgressStore implements ProgressStore {

    private final JdbcClient jdbc;

    JdbcProgressStore(JdbcClient jdbc) {
        this.jdbc = jdbc;
    }

    @Override
    public List<LessonProgress> lessonProgress(Long accountId, Collection<Long> courseIds) {
        if (courseIds.isEmpty()) return List.of();
        return jdbc.sql("""
                SELECT l.id, l.course_id, count(q.id) AS asked,
                       count(q.id) FILTER (WHERE EXISTS (SELECT 1 FROM question_attempts a
                                                         WHERE a.question_id = q.id AND a.account_id = :account AND a.correct)) AS solved,
                       EXISTS (SELECT 1 FROM lesson_completions c WHERE c.lesson_id = l.id AND c.account_id = :account) AS completed
                FROM course_lessons l LEFT JOIN course_questions q ON q.lesson_id = l.id
                WHERE l.course_id = ANY(:courses)
                GROUP BY l.id, l.course_id
                ORDER BY l.course_id, l.position, l.id""")
                .param("account", accountId).param("courses", courseIds.toArray(Long[]::new))
                .query((row, number) -> new LessonProgress(row.getLong("id"), row.getLong("course_id"), row.getInt("asked"), row.getInt("solved"), row.getBoolean("completed")))
                .list();
    }

    @Override
    public Set<Long> solvedQuestions(Long accountId, Long lessonId) {
        return new HashSet<>(jdbc.sql("""
                SELECT q.id FROM course_questions q
                WHERE q.lesson_id = :lesson
                  AND EXISTS (SELECT 1 FROM question_attempts a WHERE a.question_id = q.id AND a.account_id = :account AND a.correct)""")
                .param("lesson", lessonId).param("account", accountId).query(Long.class).list());
    }

    @Override
    public void recordAttempt(QuestionAttempt attempt) {
        jdbc.sql("INSERT INTO question_attempts (account_id, question_id, choices, correct, created_at) VALUES (:account, :question, :choices, :correct, :at)")
                .param("account", attempt.accountId()).param("question", attempt.questionId())
                .param("choices", attempt.choices().toArray(Integer[]::new)).param("correct", attempt.correct()).param("at", at(attempt.at())).update();
    }

    @Override
    public void complete(Long accountId, Long lessonId, Instant now) {
        jdbc.sql("INSERT INTO lesson_completions (account_id, lesson_id, completed_at) VALUES (:account, :lesson, :at) ON CONFLICT DO NOTHING")
                .param("account", accountId).param("lesson", lessonId).param("at", at(now)).update();
    }
}
