package com.brandonkamga.lescracks.engagement.application;

import com.brandonkamga.lescracks.engagement.domain.model.TargetType;

import java.util.Collection;

/** The figures the dashboard reads about views, each computed by one SQL query. */
public interface EngagementStatistics {

    /** How many of these visitors opened at least one target of the type. */
    long countViewers(TargetType type, Collection<String> visitorKeys);
}
