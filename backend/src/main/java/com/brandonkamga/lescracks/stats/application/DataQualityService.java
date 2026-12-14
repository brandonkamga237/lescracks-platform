package com.brandonkamga.lescracks.stats.application;

import com.brandonkamga.lescracks.stats.domain.model.ForecastCheck;

import java.time.LocalDate;
import java.util.List;

/** Can the figures be trusted: are the measurements arriving, and did the forecasts come true. */
public interface DataQualityService {

    Quality quality();

    /**
     * {@code daysWithVisits} counts the last fourteen; the audience figures are of the last seven and
     * null when it does not answer; the sign-ups are those of the last ninety days.
     */
    record Quality(LocalDate visitsSince, long daysWithVisits, boolean audienceAvailable, Long views, Long completions,
                   long signups, long signupsWithSource, List<Series> forecasts) {
    }

    /** {@code check} is null while the known weeks are too few to replay. */
    record Series(Measure measure, int weeksKnown, ForecastCheck check) {
    }

    enum Measure { NEW_MEMBERS, ACTIVE_MEMBERS }
}
