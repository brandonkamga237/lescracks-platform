package com.brandonkamga.lescracks.stats.domain.model;

import java.util.Comparator;
import java.util.List;
import java.util.Map;

/** A theme members say they care about, against how much is published on it: what to write next. */
public record ThemeGap(String theme, long interested, long articles) {

    /** Members waiting per article, the one still to be written included. */
    private double demand() {
        return interested / (articles + 1.0);
    }

    /** Both counts are keyed by theme id; an interest whose theme no longer exists is left out. */
    public static List<ThemeGap> rank(Map<Long, String> themes, Map<Long, Long> interested, Map<Long, Long> published, int limit) {
        return interested.entrySet().stream()
                .filter(entry -> themes.containsKey(entry.getKey()) && entry.getValue() > 0)
                .map(entry -> new ThemeGap(themes.get(entry.getKey()), entry.getValue(), published.getOrDefault(entry.getKey(), 0L)))
                .sorted(Comparator.comparingDouble(ThemeGap::demand).reversed().thenComparing(ThemeGap::theme))
                .limit(limit)
                .toList();
    }
}
