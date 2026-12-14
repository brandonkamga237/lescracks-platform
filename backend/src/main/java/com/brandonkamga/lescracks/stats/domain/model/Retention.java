package com.brandonkamga.lescracks.stats.domain.model;

import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;

/**
 * How many members come back, counted only over members followed since they signed up and over
 * periods that are over for all of them: a share never mixes "did not come" with "cannot tell yet".
 */
public record Retention(List<Window> windows, List<Cohort> cohorts) {

    private static final int COHORT_WEEKS = 8;

    /** Days {@code from} to {@code to} after signing up; {@code members} had lived through all of them. */
    public record Window(int from, int to, long members, long returned) {
    }

    /** Members who signed up in the week starting {@code week}; {@code returned} per following week. */
    public record Cohort(LocalDate week, long members, List<Long> returned) {
    }

    public record Member(LocalDate signedUp, List<LocalDate> days) {

        private boolean cameBetween(int from, int to) {
            return days.stream().anyMatch(day -> !day.isBefore(signedUp.plusDays(from)) && !day.isAfter(signedUp.plusDays(to)));
        }
    }

    public static Retention of(List<Member> members, LocalDate today, LocalDate trackingStart) {
        List<Member> followed = trackingStart == null ? List.of()
                : members.stream().filter(member -> !member.signedUp().isBefore(trackingStart)).toList();
        return new Retention(
                List.of(window(followed, today, 1, 7), window(followed, today, 8, 30), window(followed, today, 31, 60)),
                cohorts(followed, today));
    }

    private static Window window(List<Member> followed, LocalDate today, int from, int to) {
        List<Member> past = followed.stream().filter(member -> member.signedUp().plusDays(to).isBefore(today)).toList();
        return new Window(from, to, past.size(), past.stream().filter(member -> member.cameBetween(from, to)).count());
    }

    private static List<Cohort> cohorts(List<Member> followed, LocalDate today) {
        List<Cohort> cohorts = new ArrayList<>();
        // The oldest first. The week w back has lived through w - 1 full weeks since its last sign-up.
        for (int back = COHORT_WEEKS + 1; back >= 2; back--) {
            LocalDate start = today.minusDays(7L * back + 6);
            LocalDate end = start.plusDays(6);
            List<Member> joined = followed.stream()
                    .filter(member -> !member.signedUp().isBefore(start) && !member.signedUp().isAfter(end))
                    .toList();
            if (joined.isEmpty()) continue;
            List<Long> returned = new ArrayList<>();
            for (int week = 1; week < back; week++) {
                int from = 7 * (week - 1) + 1;
                int to = 7 * week;
                returned.add(joined.stream().filter(member -> member.cameBetween(from, to)).count());
            }
            cohorts.add(new Cohort(start, joined.size(), returned));
        }
        return cohorts;
    }
}
