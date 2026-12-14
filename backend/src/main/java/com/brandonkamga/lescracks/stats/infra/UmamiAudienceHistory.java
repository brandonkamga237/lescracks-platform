package com.brandonkamga.lescracks.stats.infra;

import com.brandonkamga.lescracks.stats.domain.port.AudienceHistory;
import com.fasterxml.jackson.databind.JsonNode;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Component;

import java.util.HashMap;
import java.util.List;
import java.util.Map;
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

    @Override
    public Optional<Map<String, Reading>> articles(Period period) {
        if (!umami.isEnabled()) return Optional.empty();
        try {
            Map<String, Reading> articles = new HashMap<>();
            JsonNode pages = umami.metrics("url", period.from(), period.to(), 500);
            if (pages != null) for (JsonNode row : pages) {
                String slug = slugOf(row.path("x").asText());
                if (slug != null) articles.merge(slug, new Reading(row.path("y").asLong(), 0), UmamiAudienceHistory::sum);
            }
            JsonNode finished = umami.eventValues(COMPLETED, "article", period.from(), period.to());
            if (finished != null) for (JsonNode row : finished) {
                articles.merge(row.path("value").asText(), new Reading(0, row.path("total").asLong()), UmamiAudienceHistory::sum);
            }
            return Optional.of(articles);
        } catch (Exception exception) {
            log.warn("Umami article readings unavailable: {}", exception.getMessage());
            return Optional.empty();
        }
    }

    private static Reading sum(Reading one, Reading other) {
        return new Reading(one.views() + other.views(), one.completions() + other.completions());
    }

    /** The slug of an article page, under its address or the one it had before; null for any other page. */
    private static String slugOf(String path) {
        for (String prefix : List.of("/blog/", "/ressources/")) {
            if (path.startsWith(prefix) && path.length() > prefix.length()) return path.substring(prefix.length());
        }
        return null;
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
