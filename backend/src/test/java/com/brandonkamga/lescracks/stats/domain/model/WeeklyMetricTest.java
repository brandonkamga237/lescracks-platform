package com.brandonkamga.lescracks.stats.domain.model;

import static org.assertj.core.api.Assertions.assertThat;

import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import java.util.Arrays;
import java.util.List;

class WeeklyMetricTest {

    @Test
    @DisplayName("a steady count of 3 a week: 4 is noise, 9 is a signal")
    void steady() {
        assertThat(UsualRange.of(List.of(3L, 3L, 3L, 3L, 3L, 3L, 3L, 3L))).isEqualTo(new UsualRange(1, 6));
        assertThat(WeeklyMetric.of(List.of(3L, 3L, 3L, 3L, 4L)).verdict()).isEqualTo(Verdict.NORMAL);
        assertThat(WeeklyMetric.of(List.of(3L, 3L, 3L, 3L, 9L)).verdict()).isEqualTo(Verdict.ABOVE);
        assertThat(WeeklyMetric.of(List.of(20L, 20L, 20L, 20L, 5L)).verdict()).isEqualTo(Verdict.BELOW);
    }

    @Test
    @DisplayName("a bursty history widens the range: one burst is not a signal where bursts are usual")
    void bursts() {
        UsualRange bursty = UsualRange.of(List.of(0L, 12L, 1L, 9L, 0L, 2L, 0L, 0L));

        assertThat(bursty.high()).isGreaterThan(UsualRange.of(List.of(3L, 3L, 3L, 3L, 3L, 3L, 3L, 3L)).high());
        assertThat(bursty.judge(9)).isEqualTo(Verdict.NORMAL);
    }

    @Test
    @DisplayName("nothing is judged before four measured weeks: unmeasured weeks do not count as zeros")
    void tooEarly() {
        WeeklyMetric metric = WeeklyMetric.of(Arrays.asList(null, null, 2L, 3L, 4L, 40L));

        assertThat(metric.verdict()).isEqualTo(Verdict.TOO_EARLY);
        assertThat(metric.current()).isEqualTo(40L);
        assertThat(metric.usual()).isNull();
        assertThat(metric.forecast()).isNull();
        assertThat(WeeklyMetric.of(Arrays.asList(null, null, 2L, 3L, 4L, 3L, 2L, 3L, 4L)).forecast()).isNotNull();
        assertThat(WeeklyMetric.of(Arrays.asList(1L, 1L, 1L, 1L, null)).verdict()).isEqualTo(Verdict.TOO_EARLY);
    }

    @Test
    @DisplayName("after weeks of nothing, one occurrence is not an alarm")
    void quiet() {
        assertThat(WeeklyMetric.of(List.of(0L, 0L, 0L, 0L, 1L)).verdict()).isEqualTo(Verdict.NORMAL);
    }
}
