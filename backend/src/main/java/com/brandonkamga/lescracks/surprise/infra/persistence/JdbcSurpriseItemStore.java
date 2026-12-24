package com.brandonkamga.lescracks.surprise.infra.persistence;

import com.brandonkamga.lescracks.surprise.domain.model.FileFormat;
import com.brandonkamga.lescracks.surprise.domain.model.GivenFile;
import com.brandonkamga.lescracks.surprise.domain.model.ItemDetails;
import com.brandonkamga.lescracks.surprise.domain.model.ItemKind;
import com.brandonkamga.lescracks.surprise.domain.model.SurpriseItem;
import com.brandonkamga.lescracks.surprise.domain.port.SurpriseItemStore;

import org.springframework.jdbc.core.RowMapper;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Component;

import java.util.Collection;
import java.util.List;
import java.util.Optional;

import static com.brandonkamga.lescracks.shared.persistence.JdbcValues.at;
import static com.brandonkamga.lescracks.shared.persistence.JdbcValues.instant;

@Component
class JdbcSurpriseItemStore implements SurpriseItemStore {

    private static final String COLUMNS = """
            id, title, description, author, kind, category_id, pages, language, cover_key, file_key, file_format,
            file_size, file_crc32, position, published, download_count, created_at, updated_at""";

    private static final RowMapper<SurpriseItem> ITEM = (row, number) -> new SurpriseItem(row.getLong("id"),
            new ItemDetails(row.getString("title"), row.getString("description"), row.getString("author"),
                    ItemKind.valueOf(row.getString("kind")), row.getObject("category_id", Long.class),
                    row.getObject("pages", Integer.class), row.getString("language")),
            row.getString("cover_key"),
            new GivenFile(row.getString("file_key"), FileFormat.valueOf(row.getString("file_format")), row.getLong("file_size"), row.getLong("file_crc32")),
            row.getInt("position"), row.getBoolean("published"), row.getLong("download_count"),
            instant(row, "created_at"), instant(row, "updated_at"));

    private final JdbcClient jdbc;

    JdbcSurpriseItemStore(JdbcClient jdbc) {
        this.jdbc = jdbc;
    }

    @Override
    public List<SurpriseItem> list() {
        return jdbc.sql("SELECT " + COLUMNS + " FROM surprise_items ORDER BY position, id").query(ITEM).list();
    }

    @Override
    public List<SurpriseItem> listPublished() {
        return jdbc.sql("SELECT " + COLUMNS + " FROM surprise_items WHERE published ORDER BY position, id").query(ITEM).list();
    }

    @Override
    public Optional<SurpriseItem> find(Long id) {
        return jdbc.sql("SELECT " + COLUMNS + " FROM surprise_items WHERE id = :id").param("id", id).query(ITEM).optional();
    }

    @Override
    public SurpriseItem add(SurpriseItem item) {
        return bind(jdbc.sql("""
                INSERT INTO surprise_items (title, description, author, kind, category_id, pages, language, cover_key, file_key,
                                            file_format, file_size, file_crc32, position, published, created_at, updated_at)
                VALUES (:title, :description, :author, :kind, :category, :pages, :language, :cover, :fileKey,
                        :format, :size, :crc, (SELECT coalesce(max(position), 0) + 1 FROM surprise_items), :published, :created, :updated)
                RETURNING\s""" + COLUMNS), item)
                .param("created", at(item.createdAt()))
                .query(ITEM).single();
    }

    @Override
    public void update(SurpriseItem item) {
        bind(jdbc.sql("""
                UPDATE surprise_items
                SET title = :title, description = :description, author = :author, kind = :kind, category_id = :category,
                    pages = :pages, language = :language, cover_key = :cover, file_key = :fileKey, file_format = :format,
                    file_size = :size, file_crc32 = :crc, published = :published, updated_at = :updated
                WHERE id = :id"""), item)
                .param("id", item.id())
                .update();
    }

    @Override
    public void delete(Long id) {
        jdbc.sql("DELETE FROM surprise_items WHERE id = :id").param("id", id).update();
    }

    @Override
    public void reorder(List<Long> ids) {
        jdbc.sql("""
                UPDATE surprise_items item SET position = ranked.place
                FROM (SELECT kept.id, row_number() OVER (ORDER BY asked.place NULLS LAST, kept.position, kept.id) AS place
                      FROM surprise_items kept
                      LEFT JOIN unnest(:ids::bigint[]) WITH ORDINALITY AS asked (id, place) ON asked.id = kept.id) ranked
                WHERE ranked.id = item.id""")
                .param("ids", ids.toArray(Long[]::new))
                .update();
    }

    @Override
    public void countDownload(Collection<Long> ids) {
        jdbc.sql("UPDATE surprise_items SET download_count = download_count + 1 WHERE id = ANY(:ids)")
                .param("ids", ids.toArray(Long[]::new))
                .update();
    }

    private static JdbcClient.StatementSpec bind(JdbcClient.StatementSpec statement, SurpriseItem item) {
        return statement
                .param("title", item.details().title())
                .param("description", item.details().description())
                .param("author", item.details().author())
                .param("kind", item.details().kind().name())
                .param("category", item.details().categoryId())
                .param("pages", item.details().pages())
                .param("language", item.details().language())
                .param("cover", item.coverKey())
                .param("fileKey", item.file().key())
                .param("format", item.file().format().name())
                .param("size", item.file().size())
                .param("crc", item.file().crc32())
                .param("published", item.published())
                .param("updated", at(item.updatedAt()));
    }
}
