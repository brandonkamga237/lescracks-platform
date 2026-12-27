package com.brandonkamga.lescracks.engagement.infra.persistence;

import com.brandonkamga.lescracks.engagement.application.EngagementStatistics;
import com.brandonkamga.lescracks.engagement.application.Readership;
import com.brandonkamga.lescracks.engagement.domain.model.TargetType;

import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Component;

import java.time.LocalDate;
import java.util.ArrayList;
import java.util.Collection;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

@Component
class JdbcEngagementStatistics implements EngagementStatistics {

    private final JdbcClient jdbc;

    JdbcEngagementStatistics(JdbcClient jdbc) {
        this.jdbc = jdbc;
    }

    @Override
    public long countViewers(TargetType type, Collection<String> visitorKeys) {
        if (visitorKeys.isEmpty()) return 0;
        return jdbc.sql("""
                        SELECT count(DISTINCT visitor_key) FROM content_views
                        WHERE visitor_key = ANY(:keys) AND target_type = :type""")
                .param("keys", visitorKeys.toArray(String[]::new)).param("type", type.name())
                .query(Long.class).single();
    }

    @Override
    public Readership readership(TargetType type, Collection<Long> ids, LocalDate since) {
        Long[] targets = ids.toArray(Long[]::new);
        List<Readership.Day> days = new ArrayList<>();
        int[] totals = new int[2];
        // Days are cut where the audience lives; the totals ride along so one scan answers both.
        jdbc.sql("""
                        WITH first_visit AS (
                            SELECT visitor_key, cast(min(viewed_at) AT TIME ZONE 'Africa/Douala' AS date) AS day
                            FROM content_views WHERE target_type = :type AND target_id = ANY(:ids) GROUP BY visitor_key)
                        SELECT day, count(*) AS people, count(*) FILTER (WHERE visitor_key LIKE 'm:%') AS members
                        FROM first_visit GROUP BY day ORDER BY day""")
                .param("type", type.name()).param("ids", targets)
                .query(row -> {
                    totals[0] += row.getInt("people");
                    totals[1] += row.getInt("members");
                    LocalDate day = row.getObject("day", LocalDate.class);
                    if (!day.isBefore(since)) days.add(new Readership.Day(day, row.getInt("people")));
                });
        return new Readership(totals[0], totals[1], days);
    }

    @Override
    public Map<Long, Integer> countReaders(TargetType type, Map<Long, Long> groupByTarget) {
        Map<Long, Integer> readers = new HashMap<>();
        if (groupByTarget.isEmpty()) return readers;
        List<Long> targets = List.copyOf(groupByTarget.keySet());
        jdbc.sql("""
                        SELECT g.group_id, count(DISTINCT v.visitor_key) AS people
                        FROM unnest(CAST(:targets AS BIGINT[]), CAST(:groups AS BIGINT[])) AS g (target_id, group_id)
                            JOIN content_views v ON v.target_type = :type AND v.target_id = g.target_id
                        GROUP BY g.group_id""")
                .param("type", type.name()).param("targets", targets.toArray(Long[]::new))
                .param("groups", targets.stream().map(groupByTarget::get).toArray(Long[]::new))
                .query(row -> { readers.put(row.getLong("group_id"), row.getInt("people")); });
        return readers;
    }
}
