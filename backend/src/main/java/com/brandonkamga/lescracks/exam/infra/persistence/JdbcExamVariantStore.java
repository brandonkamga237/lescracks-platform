package com.brandonkamga.lescracks.exam.infra.persistence;

import com.brandonkamga.lescracks.exam.domain.model.ExamVariant;
import com.brandonkamga.lescracks.exam.domain.port.ExamVariantStore;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;

import org.springframework.jdbc.core.RowMapper;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Component;

import java.util.List;
import java.util.Map;
import java.util.Optional;

import static com.brandonkamga.lescracks.shared.persistence.JdbcValues.at;
import static com.brandonkamga.lescracks.shared.persistence.JdbcValues.instant;

@Component
class JdbcExamVariantStore implements ExamVariantStore {

    private static final String COLUMNS = "id, exam_id, label, file_key, file_name, file_size, answers, created_at";
    private static final TypeReference<Map<String, String>> ANSWERS = new TypeReference<>() { };

    private final JdbcClient jdbc;
    private final ObjectMapper json;
    private final RowMapper<ExamVariant> variant;

    JdbcExamVariantStore(JdbcClient jdbc, ObjectMapper json) {
        this.jdbc = jdbc;
        this.json = json;
        this.variant = (row, number) -> new ExamVariant(row.getLong("id"), row.getLong("exam_id"), row.getString("label"),
                row.getString("file_key"), row.getString("file_name"), row.getLong("file_size"),
                read(row.getString("answers")), instant(row, "created_at"));
    }

    @Override
    public List<ExamVariant> list(Long examId) {
        return jdbc.sql("SELECT " + COLUMNS + " FROM exam_variants WHERE exam_id = :examId ORDER BY label")
                .param("examId", examId).query(variant).list();
    }

    @Override
    public Optional<ExamVariant> find(Long examId, Long id) {
        return jdbc.sql("SELECT " + COLUMNS + " FROM exam_variants WHERE exam_id = :examId AND id = :id")
                .param("examId", examId).param("id", id).query(variant).optional();
    }

    @Override
    public boolean labelTaken(Long examId, String label) {
        return jdbc.sql("SELECT EXISTS (SELECT 1 FROM exam_variants WHERE exam_id = :examId AND label = :label)")
                .param("examId", examId).param("label", label).query(Boolean.class).single();
    }

    @Override
    public ExamVariant save(ExamVariant saved) {
        Long id = jdbc.sql("""
                        INSERT INTO exam_variants (exam_id, label, file_key, file_name, file_size, answers, created_at)
                        VALUES (:examId, :label, :fileKey, :fileName, :fileSize, CAST(:answers AS jsonb), :createdAt)
                        RETURNING id""")
                .param("examId", saved.examId())
                .param("label", saved.label())
                .param("fileKey", saved.fileKey())
                .param("fileName", saved.fileName())
                .param("fileSize", saved.hasFile() ? saved.fileSize() : null)
                .param("answers", write(saved.answers()))
                .param("createdAt", at(saved.createdAt()))
                .query(Long.class).single();
        return new ExamVariant(id, saved.examId(), saved.label(), saved.fileKey(), saved.fileName(), saved.fileSize(),
                saved.answers(), saved.createdAt());
    }

    @Override
    public void delete(Long id) {
        jdbc.sql("DELETE FROM exam_variants WHERE id = :id").param("id", id).update();
    }

    private String write(Map<String, String> answers) {
        try {
            return json.writeValueAsString(answers);
        } catch (JsonProcessingException failure) {
            throw new IllegalStateException("Answers could not be written", failure);
        }
    }

    private Map<String, String> read(String text) {
        try {
            return json.readValue(text, ANSWERS);
        } catch (JsonProcessingException failure) {
            throw new IllegalStateException("Answers could not be read", failure);
        }
    }
}
