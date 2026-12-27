package com.brandonkamga.lescracks.course.infra.persistence;

import com.brandonkamga.lescracks.course.domain.model.CourseRating;
import com.brandonkamga.lescracks.course.domain.model.FeedbackSearch;
import com.brandonkamga.lescracks.course.domain.model.RatingFigures;
import com.brandonkamga.lescracks.course.domain.port.CourseRatings;
import com.brandonkamga.lescracks.shared.paging.PageQuery;
import com.brandonkamga.lescracks.shared.paging.Paged;

import org.springframework.jdbc.core.RowMapper;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Component;

import java.util.ArrayList;
import java.util.Collection;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;

import static com.brandonkamga.lescracks.shared.persistence.JdbcValues.at;
import static com.brandonkamga.lescracks.shared.persistence.JdbcValues.instant;

@Component
class JdbcCourseRatings implements CourseRatings {

    private static final RowMapper<CourseRating> ROW = (row, number) -> new CourseRating(row.getLong("course_id"), row.getLong("account_id"),
            row.getInt("stars"), row.getString("comment"), instant(row, "updated_at"));

    private final JdbcClient jdbc;

    JdbcCourseRatings(JdbcClient jdbc) {
        this.jdbc = jdbc;
    }

    @Override
    public void save(CourseRating rating) {
        jdbc.sql("""
                        INSERT INTO course_ratings (course_id, account_id, stars, comment, created_at, updated_at)
                        VALUES (:course, :account, :stars, :comment, :at, :at)
                        ON CONFLICT (course_id, account_id) DO UPDATE SET stars = EXCLUDED.stars, comment = EXCLUDED.comment, updated_at = EXCLUDED.updated_at""")
                .param("course", rating.courseId()).param("account", rating.accountId())
                .param("stars", rating.stars()).param("comment", rating.comment()).param("at", at(rating.ratedAt())).update();
    }

    @Override
    public Optional<CourseRating> find(Long courseId, Long accountId) {
        return jdbc.sql("SELECT course_id, account_id, stars, comment, updated_at FROM course_ratings WHERE course_id = :course AND account_id = :account")
                .param("course", courseId).param("account", accountId).query(ROW).optional();
    }

    @Override
    public Map<Long, RatingFigures> figures(Collection<Long> courseIds) {
        Map<Long, RatingFigures> found = new HashMap<>();
        if (courseIds.isEmpty()) return found;
        jdbc.sql("SELECT course_id, round(avg(stars), 1) AS average, count(*) AS members FROM course_ratings WHERE course_id IN (:ids) GROUP BY course_id")
                .param("ids", courseIds)
                .query(row -> { found.put(row.getLong("course_id"), new RatingFigures(row.getDouble("average"), row.getInt("members"))); });
        return found;
    }

    @Override
    public Map<Integer, Integer> spread(Long courseId) {
        Map<Integer, Integer> found = new HashMap<>();
        jdbc.sql("SELECT stars, count(*) AS members FROM course_ratings WHERE course_id = :course GROUP BY stars").param("course", courseId)
                .query(row -> { found.put(row.getInt("stars"), row.getInt("members")); });
        return found;
    }

    @Override
    public Paged<CourseRating> search(FeedbackSearch search, PageQuery page) {
        List<Long> totals = new ArrayList<>();
        List<CourseRating> found = jdbc.sql("""
                        SELECT course_id, account_id, stars, comment, updated_at, count(*) OVER () AS total FROM course_ratings
                        WHERE (CAST(:course AS BIGINT) IS NULL OR course_id = :course)
                          AND (CAST(:stars AS INTEGER) IS NULL OR stars = :stars)
                          AND (NOT :commented OR comment <> '')
                        ORDER BY updated_at DESC, course_id, account_id LIMIT :limit OFFSET :offset""")
                .param("course", search.courseId()).param("stars", search.stars()).param("commented", search.commented())
                .param("limit", page.size()).param("offset", (long) page.page() * page.size())
                .query((row, number) -> {
                    if (number == 0) totals.add(row.getLong("total"));
                    return ROW.mapRow(row, number);
                }).list();
        return new Paged<>(found, page.page(), page.size(), totals.isEmpty() ? 0 : totals.get(0));
    }
}
