package com.brandonkamga.lescracks.stats.application;

/** What the members who signed up recently have done since: each step counted on its own. */
public interface ActivationService {

    Activation activation(int days);

    /**
     * {@code onboarded} answered or put off the welcome questions; {@code returned} came back at least
     * a day after signing up; {@code opened} read at least one article while signed in.
     */
    record Activation(int days, long signedUp, long confirmed, long onboarded, long returned, long opened) {
    }
}
