package com.brandonkamga.lescracks.engagement.application;

import com.brandonkamga.lescracks.engagement.domain.model.TargetType;

import java.time.LocalDate;
import java.util.Collection;
import java.util.Map;

/** The figures the dashboard reads about views, each computed by one SQL query. */
public interface EngagementStatistics {

    /** How many of these visitors opened at least one target of the type. */
    long countViewers(TargetType type, Collection<String> visitorKeys);

    /** Everybody who opened at least one of these targets, and when they first came, from the given day on. */
    Readership readership(TargetType type, Collection<Long> ids, LocalDate since);

    /** Distinct visitors per group of targets, in one query; a group nobody opened is absent. */
    Map<Long, Integer> countReaders(TargetType type, Map<Long, Long> groupByTarget);
}
