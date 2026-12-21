package com.brandonkamga.lescracks.exam.infra.persistence;

import com.brandonkamga.lescracks.exam.domain.model.ExamGrade;
import com.brandonkamga.lescracks.exam.domain.model.GradeSource;
import com.brandonkamga.lescracks.exam.domain.port.ExamGradeStore;

import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Component;

import java.util.Collection;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

import static com.brandonkamga.lescracks.shared.persistence.JdbcValues.at;
import static com.brandonkamga.lescracks.shared.persistence.JdbcValues.enumOf;
import static com.brandonkamga.lescracks.shared.persistence.JdbcValues.instant;

@Component
class JdbcExamGradeStore implements ExamGradeStore {

    private static final String UPSERT = """
            INSERT INTO exam_grades (attempt_id, block_id, points, source, comment, graded_at)
            VALUES (:attempt, :block, :points, :source, :comment, :at)
            ON CONFLICT (attempt_id, block_id)
            DO UPDATE SET points = EXCLUDED.points, source = EXCLUDED.source, comment = EXCLUDED.comment, graded_at = EXCLUDED.graded_at""";

    private final JdbcClient jdbc;

    JdbcExamGradeStore(JdbcClient jdbc) {
        this.jdbc = jdbc;
    }

    @Override
    public Map<String, ExamGrade> grades(Long attemptId) {
        Map<String, ExamGrade> grades = new HashMap<>();
        jdbc.sql("SELECT attempt_id, block_id, points, source, comment, graded_at FROM exam_grades WHERE attempt_id = :attempt")
                .param("attempt", attemptId)
                .query((row, number) -> grades.put(row.getString("block_id"), new ExamGrade(row.getLong("attempt_id"), row.getString("block_id"),
                        row.getInt("points"), enumOf(row, "source", GradeSource.class), row.getString("comment"), instant(row, "graded_at"))))
                .list();
        return grades;
    }

    @Override
    public Map<Long, Long> countGraded(Collection<Long> attemptIds) {
        Map<Long, Long> counts = new HashMap<>();
        if (attemptIds.isEmpty()) return counts;
        jdbc.sql("SELECT attempt_id, count(*) AS total FROM exam_grades WHERE attempt_id IN (:ids) AND source <> 'SUGGESTED' GROUP BY attempt_id")
                .param("ids", attemptIds)
                .query((row, number) -> counts.put(row.getLong("attempt_id"), row.getLong("total"))).list();
        return counts;
    }

    @Override
    public void save(ExamGrade grade) {
        bind(jdbc.sql(UPSERT), grade).update();
    }

    @Override
    public void saveAll(List<ExamGrade> grades) {
        grades.forEach(this::save);
    }

    private static JdbcClient.StatementSpec bind(JdbcClient.StatementSpec statement, ExamGrade grade) {
        return statement.param("attempt", grade.attemptId()).param("block", grade.blockId()).param("points", grade.points())
                .param("source", grade.source().name()).param("comment", grade.comment().isEmpty() ? null : grade.comment()).param("at", at(grade.gradedAt()));
    }
}
