package com.brandonkamga.lescracks.stats.domain.port;

import java.time.Instant;
import java.util.List;
import java.util.Map;
import java.util.Optional;

/** What the audience measurement saw of the articles, period by period. */
public interface AudienceHistory {

    /** One reading per period, in the same order; empty when the audience cannot be read. */
    Optional<List<Reading>> readings(List<Period> periods);

    /** Openings and complete reads of each article over one period, keyed by slug; empty when unreadable. */
    Optional<Map<String, Reading>> articles(Period period);

    record Period(Instant from, Instant to) {
    }

    /** {@code views}: article pages opened; {@code completions}: articles read to the end. */
    record Reading(long views, long completions) {
    }
}
