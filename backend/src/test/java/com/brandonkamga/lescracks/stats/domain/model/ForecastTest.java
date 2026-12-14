package com.brandonkamga.lescracks.stats.domain.model;

import static org.assertj.core.api.Assertions.assertThat;

import com.brandonkamga.lescracks.stats.domain.model.Forecast.Method;

import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import java.util.List;

class ForecastTest {

    @Test
    @DisplayName("nothing is forecast before three past weeks could be predicted and checked")
    void tooShort() {
        assertThat(Forecast.of(List.of(1L, 2L, 3L, 4L, 5L, 6L))).isEmpty();
        assertThat(Forecast.of(List.of(1L, 2L, 3L, 4L, 5L, 6L, 7L))).isPresent();
    }

    @Test
    @DisplayName("on a flat history the simplest method wins and says the same again")
    void flat() {
        Forecast forecast = Forecast.of(List.of(3L, 3L, 3L, 3L, 3L, 3L, 3L, 3L)).orElseThrow();

        assertThat(forecast.method()).isEqualTo(Method.LAST_WEEK);
        assertThat(forecast.error()).isZero();
        assertThat(forecast.tested()).isEqualTo(4);
        assertThat(forecast.weeks()).hasSize(4).allSatisfy(week -> {
            assertThat(week.expected()).isEqualTo(3);
            assertThat(week.low()).isLessThan(3);
            assertThat(week.high()).isGreaterThan(3);
        });
    }

    @Test
    @DisplayName("a steady rise is followed by the damped trend, which slows down")
    void rising() {
        Forecast forecast = Forecast.of(List.of(2L, 6L, 10L, 14L, 18L, 22L, 26L, 30L, 34L)).orElseThrow();

        assertThat(forecast.method()).isEqualTo(Method.TREND);
        List<Long> expected = forecast.weeks().stream().map(Forecast.Week::expected).toList();
        assertThat(expected.getFirst()).isGreaterThan(30);
        assertThat(expected).isSorted();
        assertThat(expected.get(3) - expected.get(2)).isLessThanOrEqualTo(expected.get(1) - expected.get(0));
    }

    @Test
    @DisplayName("on noise around a level the average wins")
    void noisy() {
        Forecast forecast = Forecast.of(List.of(10L, 2L, 10L, 2L, 10L, 2L, 10L, 2L, 10L)).orElseThrow();

        assertThat(forecast.method()).isEqualTo(Method.AVERAGE);
    }

    @Test
    @DisplayName("the range widens with the distance")
    void widens() {
        Forecast forecast = Forecast.of(List.of(5L, 12L, 3L, 15L, 6L, 11L, 2L, 14L, 8L)).orElseThrow();

        Forecast.Week next = forecast.weeks().getFirst();
        Forecast.Week fourth = forecast.weeks().getLast();
        assertThat(fourth.high() - fourth.low()).isGreaterThan(next.high() - next.low());
    }

    @Test
    @DisplayName("weeks of nothing forecast nothing, without a negative or broken range")
    void silent() {
        assertThat(Forecast.of(List.of(0L, 0L, 0L, 0L, 0L, 0L, 0L)).orElseThrow().weeks())
                .allSatisfy(week -> {
                    assertThat(week.expected()).isZero();
                    assertThat(week.low()).isZero();
                    assertThat(week.high()).isLessThanOrEqualTo(2);
                });
    }
}
