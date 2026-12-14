package com.brandonkamga.lescracks.stats.infra;

import com.brandonkamga.lescracks.stats.domain.port.AudienceHistory;
import com.fasterxml.jackson.databind.JsonNode;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Component;

import java.util.List;
import java.util.Optional;
import java.util.function.Predicate;

@Component
class UmamiAudienceHistory implements AudienceHistory {

    private static final Logger log = LoggerFactory.getLogger(UmamiAudienceHistory.class);
    /** The event an article page sends when its end scrolls into view. */
    private static final String COMPLETED = "Article lu en entier";

    private final UmamiClient umami;

    UmamiAudienceHistory(UmamiClient umami) {
        this.umami = umami;
    }

    @Override
    public Optional<List<Reading>> readings(List<Period> periods) {
        if (!umami.isEnabled()) return Optional.empty();
        try {
            return Optional.of(periods.stream().map(this::reading).toList());
        } catch (Exception exception) {
            log.warn("Umami history unavailable: {}", exception.getMessage());
            return Optional.empty();
        }
    }

    private Reading reading(Period period) {
        JsonNode pages = umami.metrics("url", period.from(), period.to(), 500);
        JsonNode events = umami.metrics("event", period.from(), period.to(), 50);
        // Articles moved from /ressources to /blog; both still count until the old links fade out.
        return new Reading(total(pages, path -> path.startsWith("/blog/") || path.startsWith("/ressources/")),
                total(events, COMPLETED::equals));
    }

    private static long total(JsonNode rows, Predicate<String> wanted) {
        long total = 0;
        if (rows == null) return total;
        for (JsonNode row : rows) {
            if (wanted.test(row.path("x").asText())) total += row.path("y").asLong();
        }
        return total;
    }
}
