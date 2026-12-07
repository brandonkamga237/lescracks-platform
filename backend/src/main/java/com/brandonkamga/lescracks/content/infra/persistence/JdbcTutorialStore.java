package com.brandonkamga.lescracks.content.infra.persistence;

import com.brandonkamga.lescracks.content.domain.model.Tutorial;
import com.brandonkamga.lescracks.content.domain.model.TutorialSearch;
import com.brandonkamga.lescracks.content.domain.model.TutorialStatus;
import com.brandonkamga.lescracks.content.domain.port.TutorialStore;
import com.brandonkamga.lescracks.shared.paging.PageQuery;
import com.brandonkamga.lescracks.shared.paging.Paged;

import org.springframework.jdbc.core.RowMapper;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Component;

import java.util.ArrayList;
import java.util.HashMap;
import java.util.HashSet;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.Set;

import static com.brandonkamga.lescracks.shared.persistence.JdbcValues.at;
import static com.brandonkamga.lescracks.shared.persistence.JdbcValues.enumOf;
import static com.brandonkamga.lescracks.shared.persistence.JdbcValues.instant;

@Component
class JdbcTutorialStore implements TutorialStore {

    private static final String COLUMNS = """
            id, slug, category_id, title, description, youtube_url, cover_image, duration_minutes, published_at, status, created_at, updated_at""";

    private static final RowMapper<Tutorial> ROW = (row, number) -> Tutorial.builder()
            .id(row.getLong("id"))
            .slug(row.getString("slug"))
            .categoryId(row.getLong("category_id"))
            .tagIds(new HashSet<>())
            .title(row.getString("title"))
            .description(row.getString("description"))
            .youtubeUrl(row.getString("youtube_url"))
            .coverImage(row.getString("cover_image"))
            .durationMinutes((Integer) row.getObject("duration_minutes"))
            .publishedAt(instant(row, "published_at"))
            .status(enumOf(row, "status", TutorialStatus.class))
            .createdAt(instant(row, "created_at"))
            .updatedAt(instant(row, "updated_at"))
            .build();

    private final JdbcClient jdbc;

    JdbcTutorialStore(JdbcClient jdbc) {
        this.jdbc = jdbc;
    }

    @Override
    public Paged<Tutorial> search(TutorialSearch search, PageQuery page) {
        List<String> clauses = new ArrayList<>();
        Map<String, Object> params = new HashMap<>();
        if (search.status() != null) {
            clauses.add("status = :status");
            params.put("status", search.status().name());
        }
        if (search.text() != null) {
            clauses.add("lower(title) LIKE :like");
            params.put("like", "%" + search.text().toLowerCase() + "%");
        }
        if (search.categoryId() != null) {
            clauses.add("category_id = :category");
            params.put("category", search.categoryId());
        }
        if (search.tagId() != null) {
            clauses.add("EXISTS (SELECT 1 FROM tutorial_tags t WHERE t.tutorial_id = tutorials.id AND t.tag_id = :tag)");
            params.put("tag", search.tagId());
        }
        String where = clauses.isEmpty() ? "" : " WHERE " + String.join(" AND ", clauses);
        params.put("limit", page.size());
        params.put("offset", (long) page.page() * page.size());
        List<Long> totals = new ArrayList<>();
        List<Tutorial> found = jdbc.sql("SELECT " + COLUMNS + ", count(*) OVER () AS total FROM tutorials" + where
                        + (search.status() == null ? " ORDER BY created_at DESC" : " ORDER BY published_at DESC NULLS LAST")
                        + ", id DESC LIMIT :limit OFFSET :offset")
                .params(params)
                .query((row, number) -> {
                    if (number == 0) totals.add(row.getLong("total"));
                    return ROW.mapRow(row, number);
                }).list();
        long total = !totals.isEmpty() ? totals.get(0) : page.page() == 0 ? 0
                : jdbc.sql("SELECT count(*) FROM tutorials" + where).params(params).query(Long.class).single();
        return new Paged<>(withTags(found), page.page(), page.size(), total);
    }

    @Override
    public Optional<Tutorial> findBySlug(String slug) {
        return withTags(jdbc.sql("SELECT " + COLUMNS + " FROM tutorials WHERE slug = :slug").param("slug", slug).query(ROW).list())
                .stream().findFirst();
    }

    @Override
    public Map<Long, Long> countPublishedByCategory() {
        Map<Long, Long> counts = new LinkedHashMap<>();
        jdbc.sql("SELECT category_id, count(*) AS n FROM tutorials WHERE status = 'PUBLISHED' GROUP BY category_id")
                .query(row -> { counts.put(row.getLong("category_id"), row.getLong("n")); });
        return counts;
    }

    @Override
    public Optional<Tutorial> findById(Long id) {
        return withTags(jdbc.sql("SELECT " + COLUMNS + " FROM tutorials WHERE id = :id").param("id", id).query(ROW).list())
                .stream().findFirst();
    }

    @Override
    public boolean slugTaken(String slug) {
        return jdbc.sql("SELECT EXISTS (SELECT 1 FROM tutorials WHERE slug = :slug)").param("slug", slug).query(Boolean.class).single();
    }

    @Override
    public Tutorial save(Tutorial tutorial) {
        var statement = tutorial.getId() == null
                ? jdbc.sql("""
                        INSERT INTO tutorials (slug, category_id, title, description, youtube_url, cover_image, duration_minutes, published_at,
                                                 status, created_at, updated_at)
                        VALUES (:slug, :category, :title, :description, :youtubeUrl, :cover, :duration, :publishedAt, :status, :createdAt, :updatedAt)
                        RETURNING id""").param("createdAt", at(tutorial.getCreatedAt()))
                : jdbc.sql("""
                        UPDATE tutorials SET slug = :slug, category_id = :category, title = :title, description = :description, youtube_url = :youtubeUrl,
                               cover_image = :cover, duration_minutes = :duration, published_at = :publishedAt, status = :status,
                               updated_at = :updatedAt
                        WHERE id = :id RETURNING id""").param("id", tutorial.getId());
        Long id = statement
                .param("slug", tutorial.getSlug())
                .param("category", tutorial.getCategoryId())
                .param("title", tutorial.getTitle())
                .param("description", tutorial.getDescription())
                .param("youtubeUrl", tutorial.getYoutubeUrl())
                .param("cover", tutorial.getCoverImage())
                .param("duration", tutorial.getDurationMinutes())
                .param("publishedAt", at(tutorial.getPublishedAt()))
                .param("status", tutorial.getStatus().name())
                .param("updatedAt", at(tutorial.getUpdatedAt()))
                .query(Long.class).single();
        saveTags(id, tutorial.getTagIds());
        return tutorial.toBuilder().id(id).build();
    }

    /** Two statements whatever the number of tags: drop what left, add what came. */
    private void saveTags(Long tutorialId, Set<Long> tagIds) {
        Long[] ids = tagIds.toArray(Long[]::new);
        jdbc.sql("DELETE FROM tutorial_tags WHERE tutorial_id = :tutorial AND NOT (tag_id = ANY(:ids))")
                .param("tutorial", tutorialId).param("ids", ids).update();
        if (ids.length == 0) return;
        jdbc.sql("INSERT INTO tutorial_tags (tutorial_id, tag_id) SELECT :tutorial, unnest(:ids) ON CONFLICT DO NOTHING")
                .param("tutorial", tutorialId).param("ids", ids).update();
    }

    @Override
    public void delete(Long id) {
        jdbc.sql("DELETE FROM tutorials WHERE id = :id").param("id", id).update();
    }

    private List<Tutorial> withTags(List<Tutorial> found) {
        if (found.isEmpty()) return found;
        Map<Long, Tutorial> byId = new HashMap<>();
        found.forEach(tutorial -> byId.put(tutorial.getId(), tutorial));
        jdbc.sql("SELECT tutorial_id, tag_id FROM tutorial_tags WHERE tutorial_id IN (:ids)").param("ids", byId.keySet())
                .query(row -> { byId.get(row.getLong("tutorial_id")).getTagIds().add(row.getLong("tag_id")); });
        return found;
    }
}
