package com.brandonkamga.lescracks.course.infra.persistence;

import com.brandonkamga.lescracks.course.domain.model.Lesson;
import com.brandonkamga.lescracks.course.domain.model.LessonContent;
import com.brandonkamga.lescracks.course.domain.model.LessonSize;
import com.brandonkamga.lescracks.course.domain.model.PublishedLesson;
import com.brandonkamga.lescracks.course.domain.port.LessonStore;

import org.springframework.jdbc.core.RowMapper;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Component;

import java.time.Instant;
import java.util.Collection;
import java.util.HashMap;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;

import static com.brandonkamga.lescracks.shared.persistence.JdbcValues.at;
import static com.brandonkamga.lescracks.shared.persistence.JdbcValues.instant;

@Component
class JdbcLessonStore implements LessonStore {

    private static final String COLUMNS = "id, course_id, slug, position, title, created_at, updated_at";

    private static final RowMapper<Lesson> ROW = (row, number) -> new Lesson(row.getLong("id"), row.getLong("course_id"), row.getString("slug"),
            row.getInt("position"), row.getString("title"), instant(row, "created_at"), instant(row, "updated_at"));

    private static final RowMapper<PublishedLesson> PUBLISHED = (row, number) -> new PublishedLesson(row.getLong("id"), row.getString("title"), row.getString("slug"),
            row.getString("course_slug"), instant(row, "updated_at"), row.getLong("course_id"));

    private final JdbcClient jdbc;

    JdbcLessonStore(JdbcClient jdbc) {
        this.jdbc = jdbc;
    }

    @Override
    public List<Lesson> list(Long courseId) {
        return jdbc.sql("SELECT " + COLUMNS + " FROM course_lessons WHERE course_id = :course ORDER BY position, id")
                .param("course", courseId).query(ROW).list();
    }

    @Override
    public Optional<Lesson> find(Long courseId, Long id) {
        return jdbc.sql("SELECT " + COLUMNS + " FROM course_lessons WHERE course_id = :course AND id = :id")
                .param("course", courseId).param("id", id).query(ROW).optional();
    }

    @Override
    public boolean slugTaken(Long courseId, String slug) {
        return jdbc.sql("SELECT EXISTS (SELECT 1 FROM course_lessons WHERE course_id = :course AND slug = :slug)")
                .param("course", courseId).param("slug", slug).query(Boolean.class).single();
    }

    @Override
    public Map<Long, Long> courseByLesson() {
        Map<Long, Long> found = new HashMap<>();
        jdbc.sql("SELECT id, course_id FROM course_lessons").query(row -> { found.put(row.getLong("id"), row.getLong("course_id")); });
        return found;
    }

    @Override
    public List<PublishedLesson> findPublished(Collection<Long> ids) {
        if (ids.isEmpty()) return List.of();
        return jdbc.sql("""
                        SELECT l.id, l.title, l.slug, c.slug AS course_slug, l.updated_at, l.course_id
                        FROM course_lessons l JOIN courses c ON c.id = l.course_id
                        WHERE l.id IN (:ids) AND c.status = 'PUBLISHED'""")
                .param("ids", ids)
                .query(PUBLISHED).list();
    }

    @Override
    public List<PublishedLesson> listPublished() {
        return jdbc.sql("""
                        SELECT l.id, l.title, l.slug, c.slug AS course_slug, l.updated_at, l.course_id
                        FROM course_lessons l JOIN courses c ON c.id = l.course_id
                        WHERE c.status = 'PUBLISHED'
                        ORDER BY c.published_at DESC, c.id, l.position, l.id""").query(PUBLISHED).list();
    }

    @Override
    public Map<Long, LessonSize> sizes(Long courseId) {
        Map<Long, LessonSize> sizes = new LinkedHashMap<>();
        jdbc.sql("""
                        SELECT l.id, length(l.body) AS characters, count(q.id) AS questions
                        FROM course_lessons l LEFT JOIN course_questions q ON q.lesson_id = l.id
                        WHERE l.course_id = :course
                        GROUP BY l.id""").param("course", courseId)
                .query(row -> { sizes.put(row.getLong("id"), new LessonSize(row.getLong("id"), row.getInt("characters"), row.getInt("questions"))); });
        return sizes;
    }

    @Override
    public Map<Long, Integer> countByCourse(Collection<Long> courseIds) {
        Map<Long, Integer> counts = new LinkedHashMap<>();
        if (courseIds.isEmpty()) return counts;
        jdbc.sql("SELECT course_id, count(*) AS n FROM course_lessons WHERE course_id IN (:ids) GROUP BY course_id")
                .param("ids", courseIds).query(row -> { counts.put(row.getLong("course_id"), row.getInt("n")); });
        return counts;
    }

    @Override
    public Lesson save(Lesson lesson) {
        var statement = lesson.id() == null
                ? jdbc.sql("""
                        INSERT INTO course_lessons (course_id, slug, position, title, created_at, updated_at)
                        VALUES (:course, :slug, :position, :title, :createdAt, :updatedAt)
                        RETURNING id""").param("course", lesson.courseId()).param("slug", lesson.slug()).param("createdAt", at(lesson.createdAt()))
                : jdbc.sql("""
                        UPDATE course_lessons SET position = :position, title = :title, updated_at = :updatedAt
                        WHERE id = :id RETURNING id""").param("id", lesson.id());
        Long id = statement
                .param("position", lesson.position())
                .param("title", lesson.title())
                .param("updatedAt", at(lesson.updatedAt()))
                .query(Long.class).single();
        return new Lesson(id, lesson.courseId(), lesson.slug(), lesson.position(), lesson.title(), lesson.createdAt(), lesson.updatedAt());
    }

    @Override
    public void arrange(Long courseId, List<Long> orderedIds) {
        Long[] ids = orderedIds.toArray(Long[]::new);
        jdbc.sql("""
                UPDATE course_lessons SET position = ordering.position
                FROM (SELECT id, ordinality - 1 AS position FROM unnest(:ids) WITH ORDINALITY AS t(id, ordinality)) AS ordering
                WHERE course_lessons.id = ordering.id AND course_lessons.course_id = :course""")
                .param("ids", ids).param("course", courseId).update();
    }

    @Override
    public Optional<LessonContent> findContent(Long lessonId) {
        return jdbc.sql("SELECT id, objective, body FROM course_lessons WHERE id = :id").param("id", lessonId)
                .query((row, number) -> new LessonContent(row.getLong("id"), row.getString("objective"), row.getString("body")))
                .optional();
    }

    @Override
    public Map<Long, LessonContent> findContents(Collection<Long> lessonIds) {
        if (lessonIds.isEmpty()) return Map.of();
        Map<Long, LessonContent> found = new HashMap<>();
        jdbc.sql("SELECT id, objective, body FROM course_lessons WHERE id = ANY(:ids)").param("ids", lessonIds.toArray(Long[]::new))
                .query((row, number) -> new LessonContent(row.getLong("id"), row.getString("objective"), row.getString("body")))
                .list().forEach(content -> found.put(content.lessonId(), content));
        return found;
    }

    @Override
    public void saveContent(LessonContent content, Instant now) {
        jdbc.sql("UPDATE course_lessons SET objective = :objective, body = :body, updated_at = :now WHERE id = :id")
                .param("id", content.lessonId()).param("objective", content.objective())
                .param("body", content.body()).param("now", at(now)).update();
    }

    @Override
    public void delete(Long id) {
        jdbc.sql("DELETE FROM course_lessons WHERE id = :id").param("id", id).update();
    }
}
