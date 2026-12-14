package com.brandonkamga.lescracks.stats.domain.model;

import static org.assertj.core.api.Assertions.assertThat;

import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import java.time.LocalDate;
import java.util.List;

class RetentionTest {

    private static final LocalDate TODAY = LocalDate.of(2031, 6, 30);

    private static Retention.Member member(int signedUpDaysAgo, int... after) {
        LocalDate signedUp = TODAY.minusDays(signedUpDaysAgo);
        return new Retention.Member(signedUp, java.util.Arrays.stream(after).mapToObj(signedUp::plusDays).toList());
    }

    @Test
    @DisplayName("a period counts only members who have lived through all of it, and were followed from the start")
    void windowsAndCohorts() {
        Retention retention = Retention.of(
                List.of(member(20, 0, 3), member(20, 0, 15), member(3, 0, 1), member(500, 0, 1)),
                TODAY, TODAY.minusDays(100));

        assertThat(retention.windows()).containsExactly(
                new Retention.Window(1, 7, 2, 1), new Retention.Window(8, 30, 0, 0), new Retention.Window(31, 60, 0, 0));
        // Signed up 20 days ago: the week two back, which has one full week behind it.
        assertThat(retention.cohorts()).containsExactly(new Retention.Cohort(TODAY.minusDays(20), 2, List.of(1L)));
    }

    @Test
    @DisplayName("nothing recorded yet says nothing")
    void noTracking() {
        Retention retention = Retention.of(List.of(member(20, 0, 3)), TODAY, null);

        assertThat(retention.cohorts()).isEmpty();
        assertThat(retention.windows()).allMatch(window -> window.members() == 0);
    }
}
