package com.brandonkamga.lescracks.stats.domain.model;

import java.util.List;

/** Where an ordinary week of a count falls, nine times in ten, learnt from the weeks before it. */
public record UsualRange(long low, long high) {

    private static final double TAIL = 0.05;
    /** The least a week is expected to hold, so that a first occurrence is not an alarm. */
    private static final double FLOOR = 0.5;

    public static UsualRange of(List<Long> history) {
        double mean = Math.max(FLOOR, history.stream().mapToLong(Long::longValue).average().orElse(0));
        double variance = history.stream().mapToDouble(value -> (value - mean) * (value - mean)).sum()
                / Math.max(1, history.size() - 1);
        // Counts that only happen by chance spread like a Poisson (variance = mean). Real traffic comes
        // in bursts: past that spread, a negative binomial keeps an ordinary burst from reading as a signal.
        double dispersion = variance > mean ? mean * mean / (variance - mean) : Double.POSITIVE_INFINITY;
        return new UsualRange(quantile(mean, dispersion, TAIL), quantile(mean, dispersion, 1 - TAIL));
    }

    public Verdict judge(long value) {
        if (value > high) return Verdict.ABOVE;
        return value < low ? Verdict.BELOW : Verdict.NORMAL;
    }

    private static long quantile(double mean, double dispersion, double probability) {
        boolean poisson = Double.isInfinite(dispersion);
        double ratio = poisson ? 0 : mean / (mean + dispersion);
        double logMass = poisson ? -mean : dispersion * Math.log1p(-ratio);
        double cumulated = Math.exp(logMass);
        long count = 0;
        while (cumulated < probability && count < 1_000_000) {
            logMass += Math.log(poisson ? mean / (count + 1) : ratio * (count + dispersion) / (count + 1));
            cumulated += Math.exp(logMass);
            count++;
        }
        return count;
    }
}
