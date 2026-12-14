package com.brandonkamga.lescracks.stats.domain.model;

import java.util.List;
import java.util.Objects;

/**
 * One figure over the last weeks, oldest first, the last one being the seven days ending today. A
 * week with nothing measured is null, which is not zero. {@code usual} is null while too early, and
 * {@code forecast} until there are enough weeks to test one.
 */
public record WeeklyMetric(List<Long> weeks, Long current, UsualRange usual, Verdict verdict, Forecast forecast) {

    private static final int MINIMUM_HISTORY = 4;

    public static WeeklyMetric of(List<Long> weeks) {
        Long current = weeks.getLast();
        List<Long> history = weeks.subList(0, weeks.size() - 1).stream().filter(Objects::nonNull).toList();
        if (current == null) return new WeeklyMetric(weeks, null, null, Verdict.TOO_EARLY, null);
        Forecast forecast = Forecast.of(weeks.stream().filter(Objects::nonNull).toList()).orElse(null);
        if (history.size() < MINIMUM_HISTORY) return new WeeklyMetric(weeks, current, null, Verdict.TOO_EARLY, forecast);
        UsualRange usual = UsualRange.of(history);
        return new WeeklyMetric(weeks, current, usual, usual.judge(current), forecast);
    }
}
