package com.brandonkamga.lescracks.exam.infra.persistence;

import com.brandonkamga.lescracks.exam.domain.model.ExamResult;
import com.brandonkamga.lescracks.exam.domain.model.StepResult;
import com.brandonkamga.lescracks.exam.domain.port.ExamResultStore;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.springframework.jdbc.core.RowMapper;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Component;

import java.util.Collection;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;

import static com.brandonkamga.lescracks.shared.persistence.JdbcValues.at;
import static com.brandonkamga.lescracks.shared.persistence.JdbcValues.instant;

@Component
class JdbcExamResultStore implements ExamResultStore {

    private static final String COLUMNS = "attempt_id, points, max_points, percent, passed, distinction, steps, published_at, review_requested_at";
    private static final TypeReference<List<StepResult>> STEPS = new TypeReference<>() { };

    private final JdbcClient jdbc;
    private final ObjectMapper json;
    private final RowMapper<ExamResult> row;

    JdbcExamResultStore(JdbcClient jdbc, ObjectMapper json) {
        this.jdbc = jdbc;
        this.json = json;
        this.row = (rows, number) -> new ExamResult(rows.getLong("attempt_id"), rows.getInt("points"), rows.getInt("max_points"), rows.getInt("percent"),
                rows.getBoolean("passed"), rows.getBoolean("distinction"), steps(rows.getString("steps")),
                instant(rows, "published_at"), instant(rows, "review_requested_at"));
    }

    @Override
    public Optional<ExamResult> find(Long attemptId) {
        return jdbc.sql("SELECT " + COLUMNS + " FROM exam_results WHERE attempt_id = :attempt").param("attempt", attemptId).query(row).optional();
    }

    @Override
    public Map<Long, ExamResult> findAll(Collection<Long> attemptIds) {
        Map<Long, ExamResult> results = new HashMap<>();
        if (attemptIds.isEmpty()) return results;
        jdbc.sql("SELECT " + COLUMNS + " FROM exam_results WHERE attempt_id IN (:ids)").param("ids", attemptIds)
                .query(row).list().forEach(result -> results.put(result.attemptId(), result));
        return results;
    }

    @Override
    public ExamResult save(ExamResult result) {
        jdbc.sql("""
                        INSERT INTO exam_results (attempt_id, points, max_points, percent, passed, distinction, steps, published_at, review_requested_at)
                        VALUES (:attempt, :points, :max, :percent, :passed, :distinction, :steps, :publishedAt, :reviewAt)
                        ON CONFLICT (attempt_id) DO UPDATE SET review_requested_at = EXCLUDED.review_requested_at""")
                .param("attempt", result.attemptId()).param("points", result.points()).param("max", result.maxPoints())
                .param("percent", result.percent()).param("passed", result.passed()).param("distinction", result.distinction())
                .param("steps", write(result.steps())).param("publishedAt", at(result.publishedAt())).param("reviewAt", at(result.reviewRequestedAt()))
                .update();
        return result;
    }

    @Override
    public void replaceAll(Collection<ExamResult> replaced) {
        if (replaced.isEmpty()) return;
        jdbc.sql("""
                        UPDATE exam_results r
                           SET points = d.points, max_points = d.max_points, percent = d.percent, passed = d.passed,
                               distinction = d.distinction, steps = d.steps
                          FROM unnest(CAST(:ids AS BIGINT[]), CAST(:points AS INT[]), CAST(:max AS INT[]), CAST(:percents AS INT[]),
                                      CAST(:passed AS BOOLEAN[]), CAST(:distinctions AS BOOLEAN[]), CAST(:steps AS TEXT[]))
                               AS d (attempt_id, points, max_points, percent, passed, distinction, steps)
                         WHERE r.attempt_id = d.attempt_id""")
                .param("ids", replaced.stream().map(ExamResult::attemptId).toArray(Long[]::new))
                .param("points", replaced.stream().map(ExamResult::points).toArray(Integer[]::new))
                .param("max", replaced.stream().map(ExamResult::maxPoints).toArray(Integer[]::new))
                .param("percents", replaced.stream().map(ExamResult::percent).toArray(Integer[]::new))
                .param("passed", replaced.stream().map(ExamResult::passed).toArray(Boolean[]::new))
                .param("distinctions", replaced.stream().map(ExamResult::distinction).toArray(Boolean[]::new))
                .param("steps", replaced.stream().map(result -> write(result.steps())).toArray(String[]::new))
                .update();
    }

    private String write(List<StepResult> steps) {
        try {
            return json.writeValueAsString(steps);
        } catch (JsonProcessingException failed) {
            throw new IllegalStateException("The steps of a result cannot be written", failed);
        }
    }

    private List<StepResult> steps(String text) {
        try {
            return json.readValue(text, STEPS);
        } catch (JsonProcessingException unreadable) {
            throw new IllegalStateException("The steps of a stored result cannot be read", unreadable);
        }
    }
}
