package com.brandonkamga.lescracks.course.infra.persistence;

import com.brandonkamga.lescracks.course.domain.model.LessonQuestion;
import com.brandonkamga.lescracks.course.domain.model.QuestionForm;
import com.brandonkamga.lescracks.course.domain.model.QuestionOption;
import com.brandonkamga.lescracks.course.domain.port.QuestionStore;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.springframework.jdbc.core.RowMapper;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Component;

import java.time.Instant;
import java.util.ArrayList;
import java.util.Collection;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;

import static com.brandonkamga.lescracks.shared.persistence.JdbcValues.at;
import static com.brandonkamga.lescracks.shared.persistence.JdbcValues.enumOf;

@Component
class JdbcQuestionStore implements QuestionStore {

    private static final TypeReference<List<QuestionOption>> OPTIONS = new TypeReference<>() { };

    private final JdbcClient jdbc;
    private final ObjectMapper json;
    private final RowMapper<LessonQuestion> row;

    JdbcQuestionStore(JdbcClient jdbc, ObjectMapper json) {
        this.jdbc = jdbc;
        this.json = json;
        this.row = (result, number) -> new LessonQuestion(result.getLong("id"), result.getLong("lesson_id"), result.getString("question_key"),
                result.getInt("position"), enumOf(result, "form", QuestionForm.class), result.getString("stem"),
                read(result.getString("options")), result.getString("explanation"));
    }

    @Override
    public Optional<LessonQuestion> findPublished(Long id) {
        return jdbc.sql("""
                SELECT q.id, q.lesson_id, q.question_key, q.position, q.form, q.stem, q.options, q.explanation
                FROM course_questions q JOIN course_lessons l ON l.id = q.lesson_id JOIN courses c ON c.id = l.course_id
                WHERE q.id = :id AND c.status = 'PUBLISHED'""")
                .param("id", id).query(row).optional();
    }

    @Override
    public Map<Long, LessonQuestion> findPublishedByIds(Collection<Long> ids) {
        if (ids.isEmpty()) return Map.of();
        Map<Long, LessonQuestion> found = new LinkedHashMap<>();
        jdbc.sql("""
                SELECT q.id, q.lesson_id, q.question_key, q.position, q.form, q.stem, q.options, q.explanation
                FROM course_questions q JOIN course_lessons l ON l.id = q.lesson_id JOIN courses c ON c.id = l.course_id
                WHERE q.id = ANY(:ids) AND c.status = 'PUBLISHED'""")
                .param("ids", ids.toArray(Long[]::new)).query(row).list().forEach(question -> found.put(question.id(), question));
        return found;
    }

    @Override
    public List<LessonQuestion> list(Long lessonId) {
        return jdbc.sql("""
                SELECT id, lesson_id, question_key, position, form, stem, options, explanation
                FROM course_questions WHERE lesson_id = :lesson ORDER BY position, id""")
                .param("lesson", lessonId).query(row).list();
    }

    @Override
    public Map<Long, List<LessonQuestion>> listByLessons(Collection<Long> lessonIds) {
        if (lessonIds.isEmpty()) return Map.of();
        Map<Long, List<LessonQuestion>> byLesson = new LinkedHashMap<>();
        jdbc.sql("""
                SELECT id, lesson_id, question_key, position, form, stem, options, explanation
                FROM course_questions WHERE lesson_id = ANY(:lessons) ORDER BY lesson_id, position, id""")
                .param("lessons", lessonIds.toArray(Long[]::new)).query(row).list()
                .forEach(question -> byLesson.computeIfAbsent(question.lessonId(), id -> new ArrayList<>()).add(question));
        return byLesson;
    }

    @Override
    public void replace(Long lessonId, List<LessonQuestion> questions, Instant now) {
        String[] keys = questions.stream().map(LessonQuestion::key).toArray(String[]::new);
        jdbc.sql("DELETE FROM course_questions WHERE lesson_id = :lesson AND NOT (question_key = ANY(:keys))")
                .param("lesson", lessonId).param("keys", keys).update();
        if (questions.isEmpty()) return;
        jdbc.sql("""
                INSERT INTO course_questions (lesson_id, question_key, position, form, stem, options, explanation, created_at, updated_at)
                SELECT :lesson, t.question_key, t.position, t.form, t.stem, CAST(t.options AS jsonb), t.explanation, :now, :now
                FROM unnest(:keys, :positions, :forms, :stems, :options, :explanations)
                     AS t(question_key, position, form, stem, options, explanation)
                ON CONFLICT (lesson_id, question_key) DO UPDATE SET position = EXCLUDED.position, form = EXCLUDED.form,
                    stem = EXCLUDED.stem, options = EXCLUDED.options, explanation = EXCLUDED.explanation, updated_at = EXCLUDED.updated_at""")
                .param("lesson", lessonId).param("now", at(now)).param("keys", keys)
                .param("positions", questions.stream().map(LessonQuestion::position).toArray(Integer[]::new))
                .param("forms", questions.stream().map(question -> question.form().name()).toArray(String[]::new))
                .param("stems", questions.stream().map(LessonQuestion::stem).toArray(String[]::new))
                .param("options", questions.stream().map(question -> write(question.options())).toArray(String[]::new))
                .param("explanations", questions.stream().map(LessonQuestion::explanation).toArray(String[]::new))
                .update();
    }

    private String write(List<QuestionOption> options) {
        try {
            return json.writeValueAsString(options);
        } catch (JsonProcessingException failure) {
            throw new IllegalStateException("Question options cannot be written", failure);
        }
    }

    private List<QuestionOption> read(String text) {
        try {
            return json.readValue(text, OPTIONS);
        } catch (JsonProcessingException failure) {
            throw new IllegalStateException("Question options cannot be read", failure);
        }
    }
}
