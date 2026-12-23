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
        return gradesOf(List.of(attemptId)).getOrDefault(attemptId, new HashMap<>());
    }

    @Override
    public Map<Long, Map<String, ExamGrade>> gradesOf(Collection<Long> attemptIds) {
        Map<Long, Map<String, ExamGrade>> grades = new HashMap<>();
        if (attemptIds.isEmpty()) return grades;
        jdbc.sql("SELECT attempt_id, block_id, points, source, comment, graded_at FROM exam_grades WHERE attempt_id IN (:ids)")
                .param("ids", attemptIds)
                .query((row, number) -> new ExamGrade(row.getLong("attempt_id"), row.getString("block_id"), row.getInt("points"),
                        enumOf(row, "source", GradeSource.class), row.getString("comment"), instant(row, "graded_at"))).list()
                .forEach(grade -> grades.computeIfAbsent(grade.attemptId(), id -> new HashMap<>()).put(grade.blockId(), grade));
        return grades;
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
