package com.brandonkamga.lescracks.stats.domain.model;

/** How far a weekly count scatters around what is expected of it. */
final class CountSpread {

    private CountSpread() {
    }

    /**
     * The value a count stays under with this probability. Pure chance spreads a count like a Poisson
     * (variance = mean); past that spread a negative binomial follows the observed one.
     */
    static long quantile(double mean, double variance, double probability) {
        double dispersion = variance > mean ? mean * mean / (variance - mean) : Double.POSITIVE_INFINITY;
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
