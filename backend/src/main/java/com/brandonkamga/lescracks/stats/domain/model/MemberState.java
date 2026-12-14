package com.brandonkamga.lescracks.stats.domain.model;

import java.time.LocalDate;
import java.time.temporal.ChronoUnit;
import java.util.List;

/** Where a member stands, from how recently and how often they came. */
public enum MemberState {
    NEW, REGULAR, ACTIVE, SLIPPING, DORMANT, NEVER_RETURNED,
    /** Signed up before visits were recorded, and not seen since: too early to say. */
    UNKNOWN;

    private static final int NEW_DAYS = 7;
    private static final int ACTIVE_DAYS = 14;
    private static final int DORMANT_DAYS = 60;
    private static final int FREQUENCY_DAYS = 30;
    private static final int REGULAR_VISITS = 4;

    /**
     * @param days          the days this member was active, in order
     * @param trackingStart the first day anyone's visit was recorded, or null if none was
     */
    public static MemberState of(LocalDate signedUp, List<LocalDate> days, LocalDate today, LocalDate trackingStart) {
        if (ChronoUnit.DAYS.between(signedUp, today) < NEW_DAYS) return NEW;
        if (trackingStart == null) return UNKNOWN;
        boolean followedFromTheStart = !signedUp.isBefore(trackingStart);
        if (followedFromTheStart && days.stream().noneMatch(day -> day.isAfter(signedUp))) return NEVER_RETURNED;
        if (days.isEmpty()) {
            return ChronoUnit.DAYS.between(trackingStart, today) > DORMANT_DAYS ? DORMANT : UNKNOWN;
        }
        long away = ChronoUnit.DAYS.between(days.getLast(), today);
        if (away > DORMANT_DAYS) return DORMANT;
        if (away > ACTIVE_DAYS) return SLIPPING;
        return recentDays(days, today) >= REGULAR_VISITS ? REGULAR : ACTIVE;
    }

    /** How many of the last thirty days the member came. */
    public static long recentDays(List<LocalDate> days, LocalDate today) {
        LocalDate after = today.minusDays(FREQUENCY_DAYS);
        return days.stream().filter(day -> day.isAfter(after) && !day.isAfter(today)).count();
    }
}
