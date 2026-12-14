package com.brandonkamga.lescracks.stats.application;

import com.brandonkamga.lescracks.stats.domain.model.MemberState;
import com.brandonkamga.lescracks.stats.domain.model.Retention;

import java.time.LocalDate;
import java.util.List;

/** Members over time: where each one stands today, and how many come back. */
public interface MemberLifecycleService {

    Segments segments();

    Returns retention();

    /**
     * {@code measuredSince} is null until a first visit is recorded; {@code predicting} tells whether
     * enough history exists for {@link Member#there()}.
     */
    record Segments(LocalDate measuredSince, boolean predicting, List<Member> members) {
    }

    /**
     * {@code activeDays} counts the last thirty; {@code there} is the chance the member has not left
     * for good, null when it cannot be estimated.
     */
    record Member(long id, String name, String email, MemberState state, LocalDate lastActive, long activeDays, Double there) {
    }

    record Returns(LocalDate measuredSince, Retention retention) {
    }
}
