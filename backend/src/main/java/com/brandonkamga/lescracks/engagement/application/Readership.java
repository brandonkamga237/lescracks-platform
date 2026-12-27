package com.brandonkamga.lescracks.engagement.application;

import java.time.LocalDate;
import java.util.List;

/** Who opened a set of targets. A person counts once, on the day of their first visit. */
public record Readership(int people, int members, List<Day> newcomers) {

    /** A day without a newcomer is absent. */
    public record Day(LocalDate date, int people) {
    }
}
