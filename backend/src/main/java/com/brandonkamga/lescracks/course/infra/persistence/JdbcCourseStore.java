package com.brandonkamga.lescracks.course.infra.persistence;

import com.brandonkamga.lescracks.course.domain.model.Course;
import com.brandonkamga.lescracks.course.domain.model.CourseSearch;
import com.brandonkamga.lescracks.course.domain.model.CourseStatus;
import com.brandonkamga.lescracks.course.domain.port.CourseStore;
import com.brandonkamga.lescracks.shared.paging.PageQuery;
import com.brandonkamga.lescracks.shared.paging.Paged;

import org.springframework.jdbc.core.RowMapper;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Component;

import java.util.Collection;
import java.util.HashMap;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.Set;

import static com.brandonkamga.lescracks.shared.persistence.JdbcValues.at;
import static com.brandonkamga.lescracks.shared.persistence.JdbcValues.enumOf;
import static com.brandonkamga.lescracks.shared.persistence.JdbcValues.instant;
import static com.brandonkamga.lescracks.shared.persistence.JdbcValues.longOrNull;

@Component
class JdbcCourseStore implements CourseStore {

    private static final String COLUMNS = """
            id, slug, title, summary, prerequisites, cover_image, category_id, next_course_id, status, published_at, created_at, updated_at""";

    private static final RowMapper<Course> ROW = (row, number) -> Course.builder()
            .id(row.getLong("id"))
            .slug(row.getString("slug"))
            .title(row.getString("title"))
            .summary(row.getString("summary"))
            .prerequisites(row.getString("prerequisites"))
            .coverImage(row.getString("cover_image"))
            .categoryId(longOrNull(row, "category_id"))
            .tagIds(new HashSet<>())
            .nextCourseId(longOrNull(row, "next_course_id"))
            .status(enumOf(row, "status", CourseStatus.class))
            .publishedAt(instant(row, "published_at"))
            .createdAt(instant(row, "created_at"))
            .updatedAt(instant(row, "updated_at"))
            .build();

    private final JdbcClient jdbc;

    JdbcCourseStore(JdbcClient jdbc) {
        this.jdbc = jdbc;
    }

    @Override
    public Paged<Course> listAll(PageQuery page) {
        List<Long> totals = new java.util.ArrayList<>();
        List<Course> found = jdbc.sql("SELECT " + COLUMNS + ", count(*) OVER () AS total FROM courses ORDER BY updated_at DESC, id DESC LIMIT :limit OFFSET :offset")
                .param("limit", page.size()).param("offset", (long) page.page() * page.size())
                .query((row, number) -> {
                    if (number == 0) totals.add(row.getLong("total"));
                    return ROW.mapRow(row, number);
                }).list();
        long total = !totals.isEmpty() ? totals.get(0) : page.page() == 0 ? 0
                : jdbc.sql("SELECT count(*) FROM courses").query(Long.class).single();
        return new Paged<>(withTags(found), page.page(), page.size(), total);
    }

    @Override
    public Paged<Course> searchPublished(CourseSearch search, PageQuery page) {
        List<Long> totals = new java.util.ArrayList<>();
        List<Course> found = jdbc.sql("SELECT " + COLUMNS + """
                , count(*) OVER () AS total FROM courses c
                WHERE c.status = 'PUBLISHED'
                  AND (CAST(:category AS BIGINT) IS NULL OR c.category_id = :category)
                  AND (CAST(:tag AS BIGINT) IS NULL OR EXISTS (SELECT 1 FROM course_tags t WHERE t.course_id = c.id AND t.tag_id = :tag))
                  AND (CAST(:stars AS INTEGER) IS NULL
                       OR (SELECT coalesce(round(avg(r.stars), 1), 5) FROM course_ratings r WHERE r.course_id = c.id) >= :stars)
                ORDER BY c.published_at DESC, c.id DESC LIMIT :limit OFFSET :offset""")
                .param("category", search.categoryId()).param("tag", search.tagId()).param("stars", search.minStars())
                .param("limit", page.size()).param("offset", (long) page.page() * page.size())
                .query((row, number) -> {
                    if (number == 0) totals.add(row.getLong("total"));
                    return ROW.mapRow(row, number);
                }).list();
        long total = !totals.isEmpty() ? totals.get(0) : 0;
        return new Paged<>(withTags(found), page.page(), page.size(), total);
    }

    @Override
    public Optional<Course> findPublishedBySlug(String slug) {
        return withTags(jdbc.sql("SELECT " + COLUMNS + " FROM courses WHERE slug = :slug AND status = 'PUBLISHED'").param("slug", slug).query(ROW).list())
                .stream().findFirst();
    }

    @Override
    public Map<Long, Long> countPublishedByCategory() {
        Map<Long, Long> counts = new HashMap<>();
        jdbc.sql("SELECT category_id, count(*) AS total FROM courses WHERE status = 'PUBLISHED' AND category_id IS NOT NULL GROUP BY category_id")
                .query(row -> { counts.put(row.getLong("category_id"), row.getLong("total")); });
        return counts;
    }

    @Override
    public Map<Long, Long> countPublishedByTag() {
        Map<Long, Long> counts = new HashMap<>();
        jdbc.sql("""
                SELECT t.tag_id, count(*) AS total FROM course_tags t JOIN courses c ON c.id = t.course_id
                WHERE c.status = 'PUBLISHED' GROUP BY t.tag_id""")
                .query(row -> { counts.put(row.getLong("tag_id"), row.getLong("total")); });
        return counts;
    }

    @Override
    public Optional<Course> findById(Long id) {
        return withTags(jdbc.sql("SELECT " + COLUMNS + " FROM courses WHERE id = :id").param("id", id).query(ROW).list()).stream().findFirst();
    }

    @Override
    public Map<Long, String> titles(Collection<Long> ids) {
        Map<Long, String> found = new HashMap<>();
        if (ids.isEmpty()) return found;
        jdbc.sql("SELECT id, title FROM courses WHERE id IN (:ids)").param("ids", ids).query(row -> { found.put(row.getLong("id"), row.getString("title")); });
        return found;
    }

    @Override
    public boolean slugTaken(String slug) {
        return jdbc.sql("SELECT EXISTS (SELECT 1 FROM courses WHERE slug = :slug)").param("slug", slug).query(Boolean.class).single();
    }

    @Override
    public Course save(Course course) {
        var statement = course.getId() == null
                ? jdbc.sql("""
                        INSERT INTO courses (slug, title, summary, prerequisites, cover_image, category_id, next_course_id, status, published_at,
                                             created_at, updated_at)
                        VALUES (:slug, :title, :summary, :prerequisites, :cover, :category, :next, :status, :publishedAt, :createdAt, :updatedAt)
                        RETURNING id""").param("createdAt", at(course.getCreatedAt()))
                : jdbc.sql("""
                        UPDATE courses SET slug = :slug, title = :title, summary = :summary, prerequisites = :prerequisites, cover_image = :cover,
                               category_id = :category, next_course_id = :next, status = :status, published_at = :publishedAt, updated_at = :updatedAt
                        WHERE id = :id RETURNING id""").param("id", course.getId());
        Long id = statement
                .param("slug", course.getSlug())
                .param("title", course.getTitle())
                .param("summary", course.getSummary())
                .param("prerequisites", course.getPrerequisites())
                .param("cover", course.getCoverImage())
                .param("category", course.getCategoryId())
                .param("next", course.getNextCourseId())
                .param("status", course.getStatus().name())
                .param("publishedAt", at(course.getPublishedAt()))
                .param("updatedAt", at(course.getUpdatedAt()))
                .query(Long.class).single();
        saveTags(id, course.getTagIds());
        return course.toBuilder().id(id).build();
    }

    /** Two statements whatever the number of tags: drop what left, add what came. */
    private void saveTags(Long courseId, Set<Long> tagIds) {
        Long[] ids = tagIds.toArray(Long[]::new);
        jdbc.sql("DELETE FROM course_tags WHERE course_id = :course AND NOT (tag_id = ANY(:ids))")
                .param("course", courseId).param("ids", ids).update();
        if (ids.length == 0) return;
        jdbc.sql("INSERT INTO course_tags (course_id, tag_id) SELECT :course, unnest(:ids) ON CONFLICT DO NOTHING")
                .param("course", courseId).param("ids", ids).update();
    }

    @Override
    public void delete(Long id) {
        jdbc.sql("DELETE FROM courses WHERE id = :id").param("id", id).update();
    }

    private List<Course> withTags(List<Course> found) {
        if (found.isEmpty()) return found;
        Map<Long, Course> byId = new HashMap<>();
        found.forEach(course -> byId.put(course.getId(), course));
        jdbc.sql("SELECT course_id, tag_id FROM course_tags WHERE course_id IN (:ids)").param("ids", byId.keySet())
                .query(row -> { byId.get(row.getLong("course_id")).getTagIds().add(row.getLong("tag_id")); });
        return found;
    }
}
