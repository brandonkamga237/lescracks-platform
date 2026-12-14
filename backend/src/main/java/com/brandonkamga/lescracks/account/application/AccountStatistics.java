package com.brandonkamga.lescracks.account.application;

import java.time.Instant;
import java.time.LocalDate;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.Set;

/** The figures the dashboard reads about accounts, each computed by one SQL query. */
public interface AccountStatistics {

    Map<String, Long> membersByStatus();

    Map<String, Long> membersByProvider();

    long verifiedMembers();

    long membersCreatedSince(Instant since);

    /** Accounts of any kind active since then. */
    long seenSince(Instant since);

    /**
     * Distinct members active in each of the last {@code weeks} seven-day periods ending on
     * {@code today}, keyed by how many periods back (0 for the latest); quiet periods are absent.
     */
    Map<Integer, Long> activeMembersByWeek(LocalDate today, int weeks);

    /** The first day activity was recorded: before it, a week without any is unknown, not quiet. */
    Optional<LocalDate> firstActivityDay();

    /** Every active account with the day it was created and the days it was active, in order. */
    List<MemberDays> memberDays();

    record MemberDays(long accountId, LocalDate signedUp, List<LocalDate> days) {
    }

    /** New members per UTC day, in order; days without one are absent. */
    Map<LocalDate, Long> memberGrowth(Instant from, Instant to);

    /** New members since then per channel they came through; "Inconnue" for those who signed up before it was recorded. */
    Map<String, Long> signupsBySource(Instant since);

    /** The first pages that new members landed on, the most productive first. */
    Map<String, Long> signupsByLandingPage(Instant since, int limit);

    /** Members who signed up since then, and how far they went. */
    SignupCohort signupsSince(Instant since);

    /** {@code returned}: came back at least a day after signing up. */
    record SignupCohort(Set<Long> accountIds, long verified, long returned) {
        public long signedUp() {
            return accountIds.size();
        }
    }
}
