package com.brandonkamga.lescracks.content.infra.persistence;

import com.brandonkamga.lescracks.content.domain.model.Tutorial;
import com.brandonkamga.lescracks.content.domain.model.TutorialStatus;
import com.brandonkamga.lescracks.content.domain.port.TutorialStore;
import com.brandonkamga.lescracks.shared.paging.PageQuery;
import com.brandonkamga.lescracks.shared.paging.Paged;

import org.springframework.jdbc.core.RowMapper;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Component;

import java.util.ArrayList;
import java.util.List;
import java.util.Optional;

import static com.brandonkamga.lescracks.shared.persistence.JdbcValues.at;
import static com.brandonkamga.lescracks.shared.persistence.JdbcValues.enumOf;
import static com.brandonkamga.lescracks.shared.persistence.JdbcValues.instant;

@Component
class JdbcTutorialStore implements TutorialStore {

    private static final String COLUMNS = """
            id, title, description, guest, youtube_url, cover_image, duration_minutes, published_at, status, created_at, updated_at""";

    private static final RowMapper<Tutorial> ROW = (row, number) -> Tutorial.builder()
            .id(row.getLong("id"))
            .title(row.getString("title"))
            .description(row.getString("description"))
            .guest(row.getString("guest"))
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
    public Paged<Tutorial> findAll(TutorialStatus status, PageQuery page) {
        String where = status == null ? "" : " WHERE status = '" + status.name() + "'";
        List<Long> totals = new ArrayList<>();
        List<Tutorial> found = jdbc.sql("SELECT " + COLUMNS + ", count(*) OVER () AS total FROM talk_videos" + where
                        + (status == null ? " ORDER BY created_at DESC" : " ORDER BY published_at DESC NULLS LAST") + ", id DESC LIMIT :limit OFFSET :offset")
                .param("limit", page.size()).param("offset", (long) page.page() * page.size())
                .query((row, number) -> {
                    if (number == 0) totals.add(row.getLong("total"));
                    return ROW.mapRow(row, number);
                }).list();
        long total = !totals.isEmpty() ? totals.get(0) : page.page() == 0 ? 0
                : jdbc.sql("SELECT count(*) FROM talk_videos" + where).query(Long.class).single();
        return new Paged<>(found, page.page(), page.size(), total);
    }

    @Override
    public Optional<Tutorial> findById(Long id) {
        return jdbc.sql("SELECT " + COLUMNS + " FROM talk_videos WHERE id = :id").param("id", id).query(ROW).optional();
    }

    @Override
    public Tutorial save(Tutorial tutorial) {
        var statement = tutorial.getId() == null
                ? jdbc.sql("""
                        INSERT INTO talk_videos (title, description, guest, youtube_url, cover_image, duration_minutes, published_at,
                                                 status, created_at, updated_at)
                        VALUES (:title, :description, :guest, :youtubeUrl, :cover, :duration, :publishedAt, :status, :createdAt, :updatedAt)
                        RETURNING id""").param("createdAt", at(tutorial.getCreatedAt()))
                : jdbc.sql("""
                        UPDATE talk_videos SET title = :title, description = :description, guest = :guest, youtube_url = :youtubeUrl,
                               cover_image = :cover, duration_minutes = :duration, published_at = :publishedAt, status = :status,
                               updated_at = :updatedAt
                        WHERE id = :id RETURNING id""").param("id", tutorial.getId());
        Long id = statement
                .param("title", tutorial.getTitle())
                .param("description", tutorial.getDescription())
                .param("guest", tutorial.getGuest())
                .param("youtubeUrl", tutorial.getYoutubeUrl())
                .param("cover", tutorial.getCoverImage())
                .param("duration", tutorial.getDurationMinutes())
                .param("publishedAt", at(tutorial.getPublishedAt()))
                .param("status", tutorial.getStatus().name())
                .param("updatedAt", at(tutorial.getUpdatedAt()))
                .query(Long.class).single();
        return tutorial.toBuilder().id(id).build();
    }

    @Override
    public void delete(Long id) {
        jdbc.sql("DELETE FROM talk_videos WHERE id = :id").param("id", id).update();
    }
}
