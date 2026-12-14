package com.brandonkamga.lescracks.stats.domain.model;

import static org.assertj.core.api.Assertions.assertThat;

import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import java.util.Collections;
import java.util.List;

class ForecastCheckTest {

    @Test
    @DisplayName("a flat past comes true every week replayed")
    void flat() {
        assertThat(ForecastCheck.of(Collections.nCopies(12, 5L))).contains(new ForecastCheck(5, 5, 0));
    }

    @Test
    @DisplayName("a jump nothing announced falls outside the range")
    void jump() {
        List<Long> history = List.of(2L, 2L, 2L, 2L, 2L, 2L, 2L, 2L, 2L, 2L, 40L);

        ForecastCheck check = ForecastCheck.of(history).orElseThrow();

        assertThat(check.weeks()).isEqualTo(4);
        assertThat(check.inside()).isEqualTo(3);
        assertThat(check.miss()).isEqualTo(9.5);
    }

    @Test
    @DisplayName("too short a past says nothing")
    void tooShort() {
        assertThat(ForecastCheck.of(Collections.nCopies(10, 5L))).isEmpty();
    }
}
