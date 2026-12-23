package com.brandonkamga.lescracks.exam.infra.persistence;

import com.brandonkamga.lescracks.exam.domain.model.Exam;
import com.brandonkamga.lescracks.exam.domain.model.ExamContent;
import com.brandonkamga.lescracks.exam.domain.model.ExamRules;
import com.brandonkamga.lescracks.exam.domain.model.ExamSearch;
import com.brandonkamga.lescracks.exam.domain.model.ExamActivity;
import com.brandonkamga.lescracks.exam.domain.model.ExamSummary;
import com.brandonkamga.lescracks.exam.domain.model.ExamVersion;
import com.brandonkamga.lescracks.exam.domain.model.Presentation;
import com.brandonkamga.lescracks.exam.domain.model.PublishedExam;
import com.brandonkamga.lescracks.exam.domain.model.VersionStatus;
import com.brandonkamga.lescracks.exam.domain.port.ExamStore;
import com.brandonkamga.lescracks.shared.paging.PageQuery;
import com.brandonkamga.lescracks.shared.paging.Paged;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.ObjectMapper;

import org.springframework.jdbc.core.RowMapper;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Component;

import java.time.Instant;
import java.util.ArrayList;
import java.util.Collection;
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
import static com.brandonkamga.lescracks.shared.persistence.JdbcValues.longOrNull;

@Component
class JdbcExamStore implements ExamStore {

    private static final String VERSION_COLUMNS = """
            id, exam_id, number, status, presentation, content, duration_minutes, pass_percent,
            distinction_percent, result_delay_days, published_at, updated_at""";

    private static final RowMapper<Exam> EXAM = (row, number) -> Exam.builder()
            .id(row.getLong("id"))
            .slug(row.getString("slug"))
            .title(row.getString("title"))
            .categoryId(longOrNull(row, "category_id"))
            .tagIds(new HashSet<>())
            .createdAt(instant(row, "created_at"))
            .updatedAt(instant(row, "updated_at"))
            .retiredAt(instant(row, "retired_at"))
            .build();

    private final JdbcClient jdbc;
    private final ObjectMapper json;
    private final RowMapper<ExamVersion> version;

    JdbcExamStore(JdbcClient jdbc, ObjectMapper json) {
        this.jdbc = jdbc;
        this.json = json;
        this.version = (row, number) -> ExamVersion.builder()
                .id(row.getLong("id"))
                .examId(row.getLong("exam_id"))
                .number(row.getInt("number"))
                .status(enumOf(row, "status", VersionStatus.class))
                .presentation(read(row.getString("presentation"), Presentation.class))
                .content(read(row.getString("content"), ExamContent.class))
                .rules(new ExamRules(row.getInt("duration_minutes"), row.getInt("pass_percent"),
                        row.getInt("distinction_percent"), row.getInt("result_delay_days")))
                .publishedAt(instant(row, "published_at"))
                .updatedAt(instant(row, "updated_at"))
                .build();
    }

    @Override
    public List<ExamSummary> list() {
        return jdbc.sql("""
                        SELECT e.id, e.slug, e.title, e.updated_at, e.retired_at IS NOT NULL AS retired,
                               max(v.number) FILTER (WHERE v.status = 'PUBLISHED') AS published_number,
                               coalesce(bool_or(v.status = 'DRAFT'), false) AS has_draft,
                               coalesce(r.waiting, 0) AS waiting, coalesce(r.open, 0) AS open, coalesce(r.sitting, 0) AS sitting,
                               coalesce(g.to_grade, 0) AS to_grade, coalesce(x.passed, 0) AS passed, coalesce(x.failed, 0) AS failed,
                               coalesce(w.total, 0) AS variants, coalesce(w.total - w.taken, 0) AS free_variants
                          FROM exams e
                          LEFT JOIN exam_versions v ON v.exam_id = e.id
                          LEFT JOIN (SELECT exam_id,
                                            count(*) FILTER (WHERE status = 'PENDING') AS waiting,
                                            count(*) FILTER (WHERE status = 'OPEN') AS open,
                                            count(*) FILTER (WHERE status = 'SITTING') AS sitting
                                       FROM exam_registrations GROUP BY exam_id) r ON r.exam_id = e.id
                          LEFT JOIN (SELECT a.exam_id, count(*) AS to_grade
                                       FROM exam_attempts a
                                       LEFT JOIN exam_results res ON res.attempt_id = a.id
                                      WHERE a.status = 'SUBMITTED' AND res.attempt_id IS NULL
                                      GROUP BY a.exam_id) g ON g.exam_id = e.id
                          LEFT JOIN (SELECT a.exam_id, count(*) FILTER (WHERE res.passed) AS passed, count(*) FILTER (WHERE NOT res.passed) AS failed
                                       FROM exam_results res JOIN exam_attempts a ON a.id = res.attempt_id
                                      GROUP BY a.exam_id) x ON x.exam_id = e.id
                          LEFT JOIN (SELECT va.exam_id, count(*) AS total, count(rg.variant_id) AS taken
                                       FROM exam_variants va LEFT JOIN exam_registrations rg ON rg.variant_id = va.id
                                      GROUP BY va.exam_id) w ON w.exam_id = e.id
                         GROUP BY e.id, r.waiting, r.open, r.sitting, g.to_grade, x.passed, x.failed, w.total, w.taken
                         ORDER BY e.updated_at DESC, e.id DESC""")
                .query((row, number) -> new ExamSummary(row.getLong("id"), row.getString("slug"), row.getString("title"),
                        row.getObject("published_number", Integer.class), row.getBoolean("has_draft"),
                        instant(row, "updated_at"), row.getBoolean("retired"),
                        new ExamActivity(row.getLong("waiting"), row.getLong("open"), row.getLong("sitting"), row.getLong("to_grade"),
                                row.getLong("passed"), row.getLong("failed"), row.getLong("variants"), row.getLong("free_variants"))))
                .list();
    }

    @Override
    public Optional<Exam> findById(Long id) {
        return jdbc.sql("SELECT id, slug, title, category_id, created_at, updated_at, retired_at FROM exams WHERE id = :id")
                .param("id", id).query(EXAM).optional().map(this::withTags);
    }

    @Override
    public Map<Long, Exam> findAll(Collection<Long> ids) {
        if (ids.isEmpty()) return Map.of();
        Map<Long, Exam> found = new HashMap<>();
        jdbc.sql("SELECT id, slug, title, category_id, created_at, updated_at, retired_at FROM exams WHERE id IN (:ids)")
                .param("ids", ids).query(EXAM).list().forEach(exam -> found.put(exam.getId(), exam));
        return found;
    }

    @Override
    public boolean slugTaken(String slug) {
        return jdbc.sql("SELECT EXISTS (SELECT 1 FROM exams WHERE slug = :slug)")
                .param("slug", slug).query(Boolean.class).single();
    }

    @Override
    public Exam save(Exam exam) {
        if (exam.getId() == null) {
            Long id = jdbc.sql("""
                            INSERT INTO exams (slug, title, category_id, created_at, updated_at)
                            VALUES (:slug, :title, :category, :createdAt, :updatedAt)
                            RETURNING id""")
                    .param("slug", exam.getSlug())
                    .param("title", exam.getTitle())
                    .param("category", exam.getCategoryId())
                    .param("createdAt", at(exam.getCreatedAt()))
                    .param("updatedAt", at(exam.getUpdatedAt()))
                    .query(Long.class).single();
            saveTags(id, exam.getTagIds());
            return exam.toBuilder().id(id).tagIds(new HashSet<>(exam.getTagIds())).build();
        }
        jdbc.sql("UPDATE exams SET title = :title, category_id = :category, updated_at = :updatedAt, retired_at = :retiredAt WHERE id = :id")
                .param("title", exam.getTitle())
                .param("category", exam.getCategoryId())
                .param("updatedAt", at(exam.getUpdatedAt()))
                .param("retiredAt", at(exam.getRetiredAt()))
                .param("id", exam.getId())
                .update();
        saveTags(exam.getId(), exam.getTagIds());
        return exam.toBuilder().tagIds(new HashSet<>(exam.getTagIds())).build();
    }

    @Override
    public void delete(Long id) {
        jdbc.sql("DELETE FROM exams WHERE id = :id").param("id", id).update();
    }

    @Override
    public Optional<ExamVersion> findDraft(Long examId) {
        return jdbc.sql("SELECT " + VERSION_COLUMNS + " FROM exam_versions WHERE exam_id = :examId AND status = 'DRAFT'")
                .param("examId", examId).query(version).optional();
    }

    @Override
    public Optional<ExamVersion> findLatestPublished(Long examId) {
        return jdbc.sql("SELECT " + VERSION_COLUMNS + """
                         FROM exam_versions
                        WHERE exam_id = :examId AND status = 'PUBLISHED'
                        ORDER BY number DESC
                        LIMIT 1""")
                .param("examId", examId).query(version).optional();
    }

    @Override
    public Optional<ExamVersion> findVersion(Long versionId) {
        return jdbc.sql("SELECT " + VERSION_COLUMNS + " FROM exam_versions WHERE id = :id")
                .param("id", versionId).query(version).optional();
    }

    @Override
    public Set<String> withdrawnQuestions(Long versionId) {
        return new HashSet<>(jdbc.sql("SELECT block_id FROM exam_withdrawn_questions WHERE version_id = :version")
                .param("version", versionId).query(String.class).list());
    }

    @Override
    public void withdrawQuestion(Long versionId, String blockId, Instant when) {
        jdbc.sql("INSERT INTO exam_withdrawn_questions (version_id, block_id, withdrawn_at) VALUES (:version, :block, :at) ON CONFLICT DO NOTHING")
                .param("version", versionId).param("block", blockId).param("at", at(when)).update();
    }

    @Override
    public ExamVersion saveVersion(ExamVersion saved) {
        boolean isNew = saved.getId() == null;
        var statement = jdbc.sql(isNew ? """
                        INSERT INTO exam_versions (exam_id, number, status, presentation, content, duration_minutes,
                            pass_percent, distinction_percent, result_delay_days, published_at, updated_at)
                        VALUES (:examId, :number, :status, CAST(:presentation AS jsonb), CAST(:content AS jsonb),
                            :duration, :pass, :distinction, :delay, :publishedAt, :updatedAt)
                        RETURNING id""" : """
                        UPDATE exam_versions
                           SET status = :status, presentation = CAST(:presentation AS jsonb),
                               content = CAST(:content AS jsonb), duration_minutes = :duration, pass_percent = :pass,
                               distinction_percent = :distinction, result_delay_days = :delay,
                               published_at = :publishedAt, updated_at = :updatedAt
                         WHERE id = :id
                        RETURNING id""")
                .param("status", saved.getStatus().name())
                .param("presentation", write(saved.getPresentation()))
                .param("content", write(saved.getContent()))
                .param("duration", saved.getRules().durationMinutes())
                .param("pass", saved.getRules().passPercent())
                .param("distinction", saved.getRules().distinctionPercent())
                .param("delay", saved.getRules().resultDelayDays())
                .param("publishedAt", at(saved.getPublishedAt()))
                .param("updatedAt", at(saved.getUpdatedAt()));
        statement = isNew
                ? statement.param("examId", saved.getExamId()).param("number", saved.getNumber())
                : statement.param("id", saved.getId());
        return saved.toBuilder().id(statement.query(Long.class).single()).build();
    }

    @Override
    public Paged<PublishedExam> searchPublished(ExamSearch search, PageQuery page) {
        List<Long> totals = new ArrayList<>();
        List<Exam> found = jdbc.sql("""
                        SELECT e.id, e.slug, e.title, e.category_id, e.created_at, e.updated_at, e.retired_at, count(*) OVER () AS total
                          FROM exams e
                         WHERE e.retired_at IS NULL
                           AND EXISTS (SELECT 1 FROM exam_versions v WHERE v.exam_id = e.id AND v.status = 'PUBLISHED')
                           AND (CAST(:category AS BIGINT) IS NULL OR e.category_id = :category)
                           AND (CAST(:tag AS BIGINT) IS NULL OR EXISTS (SELECT 1 FROM exam_tags t WHERE t.exam_id = e.id AND t.tag_id = :tag))
                         ORDER BY (SELECT min(v.published_at) FROM exam_versions v WHERE v.exam_id = e.id AND v.status = 'PUBLISHED') DESC, e.id DESC
                         LIMIT :limit OFFSET :offset""")
                .param("category", search.categoryId()).param("tag", search.tagId())
                .param("limit", page.size()).param("offset", (long) page.page() * page.size())
                .query((row, number) -> {
                    if (number == 0) totals.add(row.getLong("total"));
                    return EXAM.mapRow(row, number);
                }).list();
        long total = totals.isEmpty() ? 0 : totals.get(0);
        return new Paged<>(published(found), page.page(), page.size(), total);
    }

    @Override
    public Optional<PublishedExam> findPublishedBySlug(String slug) {
        List<Exam> found = jdbc.sql("""
                        SELECT id, slug, title, category_id, created_at, updated_at, retired_at FROM exams
                         WHERE slug = :slug AND EXISTS (SELECT 1 FROM exam_versions v WHERE v.exam_id = exams.id AND v.status = 'PUBLISHED')""")
                .param("slug", slug).query(EXAM).list();
        return published(found).stream().findFirst();
    }

    @Override
    public Map<Long, Long> countPublishedByCategory() {
        Map<Long, Long> counts = new HashMap<>();
        jdbc.sql("""
                SELECT e.category_id, count(*) AS total FROM exams e
                 WHERE e.category_id IS NOT NULL AND e.retired_at IS NULL AND EXISTS (SELECT 1 FROM exam_versions v WHERE v.exam_id = e.id AND v.status = 'PUBLISHED')
                 GROUP BY e.category_id""")
                .query(row -> { counts.put(row.getLong("category_id"), row.getLong("total")); });
        return counts;
    }

    @Override
    public Map<Long, Long> countPublishedByTag() {
        Map<Long, Long> counts = new HashMap<>();
        jdbc.sql("""
                SELECT t.tag_id, count(*) AS total FROM exam_tags t JOIN exams e ON e.id = t.exam_id
                 WHERE e.retired_at IS NULL AND EXISTS (SELECT 1 FROM exam_versions v WHERE v.exam_id = t.exam_id AND v.status = 'PUBLISHED')
                 GROUP BY t.tag_id""")
                .query(row -> { counts.put(row.getLong("tag_id"), row.getLong("total")); });
        return counts;
    }

    /** The latest published version and the tags of every exam of the page, in two statements. */
    private List<PublishedExam> published(List<Exam> exams) {
        if (exams.isEmpty()) return List.of();
        Map<Long, Exam> byId = new LinkedHashMap<>();
        exams.forEach(exam -> byId.put(exam.getId(), exam));
        jdbc.sql("SELECT exam_id, tag_id FROM exam_tags WHERE exam_id IN (:ids)").param("ids", byId.keySet())
                .query(row -> { byId.get(row.getLong("exam_id")).getTagIds().add(row.getLong("tag_id")); });
        Map<Long, ExamVersion> versions = new HashMap<>();
        jdbc.sql("SELECT DISTINCT ON (exam_id) " + VERSION_COLUMNS + """
                         FROM exam_versions
                        WHERE exam_id IN (:ids) AND status = 'PUBLISHED'
                        ORDER BY exam_id, number DESC""")
                .param("ids", byId.keySet()).query(version).list().forEach(latest -> versions.put(latest.getExamId(), latest));
        return exams.stream().map(exam -> new PublishedExam(exam, versions.get(exam.getId()))).toList();
    }

    /** Two statements whatever the number of tags: drop what left, add what came. */
    private void saveTags(Long examId, Set<Long> tagIds) {
        Long[] ids = tagIds.toArray(Long[]::new);
        jdbc.sql("DELETE FROM exam_tags WHERE exam_id = :exam AND NOT (tag_id = ANY(:ids))")
                .param("exam", examId).param("ids", ids).update();
        if (ids.length == 0) return;
        jdbc.sql("INSERT INTO exam_tags (exam_id, tag_id) SELECT :exam, unnest(:ids) ON CONFLICT DO NOTHING")
                .param("exam", examId).param("ids", ids).update();
    }

    private Exam withTags(Exam exam) {
        jdbc.sql("SELECT tag_id FROM exam_tags WHERE exam_id = :exam").param("exam", exam.getId())
                .query(row -> { exam.getTagIds().add(row.getLong("tag_id")); });
        return exam;
    }

    private <T> T read(String stored, Class<T> type) {
        try {
            return json.readValue(stored, type);
        } catch (JsonProcessingException unreadable) {
            throw new IllegalStateException("A stored exam version cannot be read", unreadable);
        }
    }

    private String write(Object value) {
        try {
            return json.writeValueAsString(value);
        } catch (JsonProcessingException unwritable) {
            throw new IllegalStateException("An exam version cannot be written", unwritable);
        }
    }
}
