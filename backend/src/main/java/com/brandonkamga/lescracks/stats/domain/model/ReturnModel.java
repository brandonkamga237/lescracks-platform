package com.brandonkamga.lescracks.stats.domain.model;

import java.util.List;
import java.util.Optional;
import java.util.stream.Collectors;

/**
 * Whether a member who has gone quiet is still around: the beta-geometric / beta-Bernoulli model
 * (Fader, Hardie and Shang, 2010), made for behaviour that happens or not at each opportunity, here a
 * day. Each member comes with their own chance on a day and may leave for good after any day; both
 * are unknown, and their spread across members is learnt from everyone's history.
 */
public record ReturnModel(double alpha, double beta, double gamma, double delta) {

    private static final int MINIMUM_MEMBERS = 30;
    private static final int MINIMUM_DAYS = 14;
    private static final int MINIMUM_RETURNING = 10;
    private static final double BOUND = 7;

    /**
     * @param visits     days the member came back after the day they signed up
     * @param lastVisit  how many days after signing up the latest one was, 0 if none
     * @param days       how many days they have had the occasion to come
     */
    public record History(int visits, int lastVisit, int days) {
    }

    /** Empty until enough members have been followed long enough for the figures to mean something. */
    public static Optional<ReturnModel> fit(List<History> histories) {
        long followed = histories.stream().filter(history -> history.days() >= MINIMUM_DAYS).count();
        long returning = histories.stream().filter(history -> history.visits() >= 2).count();
        if (followed < MINIMUM_MEMBERS || returning < MINIMUM_RETURNING) return Optional.empty();
        // Members with the same history weigh the same: each distinct one is worked out once.
        var counted = histories.stream().filter(history -> history.days() > 0)
                .collect(Collectors.groupingBy(history -> history, Collectors.counting()));
        double[] found = NelderMead.minimise(logs -> {
            ReturnModel model = fromLogs(logs);
            double loss = 0;
            for (var entry : counted.entrySet()) loss -= entry.getValue() * Math.log(model.likelihood(entry.getKey()));
            // A faint pull towards the middle keeps the search from drifting where the data says nothing.
            for (double log : logs) loss += 0.01 * log * log;
            return loss;
        }, new double[]{0, 0, 0, 0});
        return Optional.of(fromLogs(found));
    }

    private static ReturnModel fromLogs(double[] logs) {
        return new ReturnModel(bounded(logs[0]), bounded(logs[1]), bounded(logs[2]), bounded(logs[3]));
    }

    private static double bounded(double log) {
        return Math.exp(Math.max(-BOUND, Math.min(BOUND, log)));
    }

    /** The chance of this exact history. */
    double likelihood(History history) {
        int x = history.visits();
        int last = history.lastVisit();
        int n = history.days();
        double total = stillThere(x, n, n);
        // Or they left after one of the days that followed their last visit.
        for (int i = 0; i < n - last; i++) {
            total += Math.exp(logBeta(alpha + x, beta + last - x + i) - logBeta(alpha, beta)
                    + logBeta(gamma + 1, delta + last + i) - logBeta(gamma, delta));
        }
        return total;
    }

    /** The chance that the member has not left for good. */
    public double probabilityThere(History history) {
        double there = stillThere(history.visits(), history.days(), history.days() + 1);
        return Math.min(1, there / likelihood(history));
    }

    private double stillThere(int visits, int days, int survived) {
        return Math.exp(logBeta(alpha + visits, beta + days - visits) - logBeta(alpha, beta)
                + logBeta(gamma, delta + survived) - logBeta(gamma, delta));
    }

    private static double logBeta(double a, double b) {
        return logGamma(a) + logGamma(b) - logGamma(a + b);
    }

    private static final double[] LANCZOS = {
            0.99999999999980993, 676.5203681218851, -1259.1392167224028, 771.32342877765313, -176.61502916214059,
            12.507343278686905, -0.13857109526572012, 9.9843695780195716e-6, 1.5056327351493116e-7};

    private static double logGamma(double value) {
        if (value < 0.5) return Math.log(Math.PI / Math.sin(Math.PI * value)) - logGamma(1 - value);
        double shifted = value - 1;
        double sum = LANCZOS[0];
        for (int i = 1; i < LANCZOS.length; i++) sum += LANCZOS[i] / (shifted + i);
        double t = shifted + 7.5;
        return 0.5 * Math.log(2 * Math.PI) + (shifted + 0.5) * Math.log(t) - t + Math.log(sum);
    }
}
