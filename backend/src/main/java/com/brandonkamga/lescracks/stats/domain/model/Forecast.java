package com.brandonkamga.lescracks.stats.domain.model;

import java.util.ArrayList;
import java.util.List;
import java.util.Optional;

/**
 * The next weeks of a count. Several methods are tried against the past, each week predicted from
 * the ones before it only, and the one that was least wrong speaks. « Same as last week » competes
 * with the others: when nothing beats it, that is what the forecast says.
 *
 * @param error  how far off the winner was, on average, per week
 * @param tested on how many past weeks it was tried
 */
public record Forecast(Method method, double error, int tested, List<Week> weeks) {

    /** One week ahead: {@code low} and {@code high} hold it eight times in ten. */
    public record Week(long expected, long low, long high) {
    }

    /** Ordered from the simplest: on equal error, the simpler one wins. */
    public enum Method {
        LAST_WEEK {
            @Override
            double predict(List<Long> past, int ahead) {
                return past.getLast();
            }
        },
        AVERAGE {
            @Override
            double predict(List<Long> past, int ahead) {
                return past.subList(Math.max(0, past.size() - TRAINING), past.size()).stream()
                        .mapToLong(Long::longValue).average().orElseThrow();
            }
        },
        /** Holt's linear smoothing with a damped trend: a slope that fades rather than runs on. */
        TREND {
            @Override
            double predict(List<Long> past, int ahead) {
                double level = past.get(1);
                double trend = past.get(1) - past.getFirst();
                for (long value : past.subList(2, past.size())) {
                    double previous = level;
                    level = 0.8 * value + 0.2 * (previous + DAMPING * trend);
                    trend = 0.4 * (level - previous) + 0.6 * DAMPING * trend;
                }
                double reach = 0;
                for (int step = 1; step <= ahead; step++) reach += Math.pow(DAMPING, step);
                return Math.max(0, level + reach * trend);
            }
        };

        private static final double DAMPING = 0.9;

        abstract double predict(List<Long> past, int ahead);
    }

    private static final int HORIZON = 4;
    private static final int TRAINING = 4;
    /** Fewer past predictions than this say nothing about which method to trust. */
    private static final int MINIMUM_TESTS = 3;
    private static final double TAIL = 0.1;

    /** {@code history} is oldest first and complete; empty while it is too short to test anything. */
    public static Optional<Forecast> of(List<Long> history) {
        int tested = history.size() - TRAINING;
        if (tested < MINIMUM_TESTS) return Optional.empty();

        Method best = null;
        double error = Double.POSITIVE_INFINITY;
        double squared = 0;
        for (Method method : Method.values()) {
            double absolute = 0;
            double square = 0;
            for (int week = TRAINING; week < history.size(); week++) {
                double miss = history.get(week) - method.predict(history.subList(0, week), 1);
                absolute += Math.abs(miss);
                square += miss * miss;
            }
            if (absolute / tested < error) {
                best = method;
                error = absolute / tested;
                squared = square / tested;
            }
        }

        List<Week> weeks = new ArrayList<>();
        for (int ahead = 1; ahead <= HORIZON; ahead++) {
            double point = best.predict(history, ahead);
            double mean = Math.max(point, 0.5);
            // The further ahead, the less the past misses bound the future: the variance grows with the distance.
            double variance = Math.max(mean, squared * ahead);
            weeks.add(new Week(Math.round(point), CountSpread.quantile(mean, variance, TAIL),
                    CountSpread.quantile(mean, variance, 1 - TAIL)));
        }
        return Optional.of(new Forecast(best, error, tested, List.copyOf(weeks)));
    }
}
