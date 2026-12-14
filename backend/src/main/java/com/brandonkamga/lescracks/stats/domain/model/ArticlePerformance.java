package com.brandonkamga.lescracks.stats.domain.model;

import java.util.Comparator;
import java.util.List;

/**
 * How well an article holds its readers. A share taken over a handful of them means little, so each
 * article starts from the whole blog's share and moves away from it as its own readers accumulate:
 * two readers out of two do not pass forty out of fifty.
 *
 * @param estimate the share of readers expected to finish it, between 0 and 1
 */
public record ArticlePerformance(String slug, String title, long opened, long completed, long signups, double estimate) {

    /** How many readers the blog's own share weighs: the more, the slower an article leaves it. */
    private static final double PRIOR_READERS = 10;

    public record Reading(String slug, String title, long opened, long completed, long signups) {
    }

    /** The share of the whole blog, the starting point of every article. */
    public static double share(List<Reading> readings) {
        long opened = readings.stream().mapToLong(Reading::opened).sum();
        long completed = readings.stream().mapToLong(reading -> Math.min(reading.completed(), reading.opened())).sum();
        return opened == 0 ? 0 : (double) completed / opened;
    }

    public static List<ArticlePerformance> rank(List<Reading> readings) {
        double prior = share(readings);
        return readings.stream()
                .map(reading -> {
                    long completed = Math.min(reading.completed(), reading.opened());
                    return new ArticlePerformance(reading.slug(), reading.title(), reading.opened(), completed, reading.signups(),
                            (completed + PRIOR_READERS * prior) / (reading.opened() + PRIOR_READERS));
                })
                .sorted(Comparator.comparingDouble(ArticlePerformance::estimate).reversed()
                        .thenComparing(Comparator.comparingLong(ArticlePerformance::opened).reversed())
                        .thenComparing(ArticlePerformance::title))
                .toList();
    }
}
