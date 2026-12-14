package com.brandonkamga.lescracks.stats.domain.model;

import java.util.List;
import java.util.Optional;

/**
 * Did the forecasts come true? The past is replayed: each week is forecast from the weeks before it
 * only, then held against what happened.
 *
 * @param weeks  how many past weeks were replayed
 * @param inside how many of them fell within the range announced, which promises eight in ten
 * @param miss   how far the expected figure was from the truth, on average
 */
public record ForecastCheck(int weeks, int inside, double miss) {

    private static final int FIRST_WEEK = 7;
    private static final int MINIMUM_WEEKS = 4;

    /** {@code history} is oldest first and complete. */
    public static Optional<ForecastCheck> of(List<Long> history) {
        int weeks = history.size() - FIRST_WEEK;
        if (weeks < MINIMUM_WEEKS) return Optional.empty();

        int inside = 0;
        double miss = 0;
        for (int week = FIRST_WEEK; week < history.size(); week++) {
            Forecast.Week announced = Forecast.of(history.subList(0, week)).orElseThrow().weeks().getFirst();
            long actual = history.get(week);
            if (actual >= announced.low() && actual <= announced.high()) inside++;
            miss += Math.abs(actual - announced.expected());
        }
        return Optional.of(new ForecastCheck(weeks, inside, miss / weeks));
    }
}
