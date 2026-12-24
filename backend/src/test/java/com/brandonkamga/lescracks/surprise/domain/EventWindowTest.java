package com.brandonkamga.lescracks.surprise.domain;

import com.brandonkamga.lescracks.surprise.domain.model.EventWindow;
import com.brandonkamga.lescracks.surprise.domain.model.Phase;

import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import java.time.Instant;
import java.time.OffsetDateTime;

import static org.assertj.core.api.Assertions.assertThat;

class EventWindowTest {

    private final EventWindow day = new EventWindow(at("2026-12-25T00:00:00+01:00"), at("2026-12-26T00:00:00+01:00"));

    private static Instant at(String text) {
        return OffsetDateTime.parse(text).toInstant();
    }

    @Test
    @DisplayName("it opens at midnight in Douala, not a second before")
    void opens() {
        assertThat(day.phase(at("2026-12-24T23:59:59.999+01:00"))).isEqualTo(Phase.BEFORE);
        assertThat(day.phase(at("2026-12-25T00:00:00+01:00"))).isEqualTo(Phase.OPEN);
        assertThat(day.phase(at("2026-12-24T23:00:00Z"))).isEqualTo(Phase.OPEN);
    }

    @Test
    @DisplayName("it stays open until 23:59:59 and closes at midnight")
    void closes() {
        assertThat(day.phase(at("2026-12-25T23:59:59.999+01:00"))).isEqualTo(Phase.OPEN);
        assertThat(day.phase(at("2026-12-26T00:00:00+01:00"))).isEqualTo(Phase.AFTER);
    }
}
