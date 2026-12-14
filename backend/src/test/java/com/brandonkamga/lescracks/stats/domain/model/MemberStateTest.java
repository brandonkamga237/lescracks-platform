package com.brandonkamga.lescracks.stats.domain.model;

import static org.assertj.core.api.Assertions.assertThat;

import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import java.time.LocalDate;
import java.util.Arrays;
import java.util.List;

class MemberStateTest {

    private static final LocalDate TODAY = LocalDate.of(2031, 6, 30);
    private static final LocalDate START = TODAY.minusDays(200);

    private static MemberState state(int signedUp, int... daysAgo) {
        List<LocalDate> days = Arrays.stream(daysAgo).mapToObj(TODAY::minusDays).toList();
        return MemberState.of(TODAY.minusDays(signedUp), days, TODAY, START);
    }

    @Test
    @DisplayName("recency and frequency decide the state")
    void states() {
        assertThat(state(3, 3)).isEqualTo(MemberState.NEW);
        assertThat(state(100, 100)).isEqualTo(MemberState.NEVER_RETURNED);
        assertThat(state(100, 100, 20, 12, 8, 2)).isEqualTo(MemberState.REGULAR);
        assertThat(state(100, 100, 2)).isEqualTo(MemberState.ACTIVE);
        assertThat(state(100, 100, 30)).isEqualTo(MemberState.SLIPPING);
        assertThat(state(100, 100, 61)).isEqualTo(MemberState.DORMANT);
    }

    @Test
    @DisplayName("an old member not seen since recording began is unknown until enough time has passed")
    void beforeTracking() {
        LocalDate old = TODAY.minusDays(400);

        assertThat(MemberState.of(old, List.of(), TODAY, TODAY.minusDays(20))).isEqualTo(MemberState.UNKNOWN);
        assertThat(MemberState.of(old, List.of(), TODAY, TODAY.minusDays(90))).isEqualTo(MemberState.DORMANT);
        assertThat(MemberState.of(old, List.of(), TODAY, null)).isEqualTo(MemberState.UNKNOWN);
    }
}
