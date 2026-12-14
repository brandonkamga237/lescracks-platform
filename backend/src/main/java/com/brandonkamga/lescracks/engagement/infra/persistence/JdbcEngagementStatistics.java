package com.brandonkamga.lescracks.engagement.infra.persistence;

import com.brandonkamga.lescracks.engagement.application.EngagementStatistics;
import com.brandonkamga.lescracks.engagement.domain.model.TargetType;

import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Component;

import java.util.Collection;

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
}
