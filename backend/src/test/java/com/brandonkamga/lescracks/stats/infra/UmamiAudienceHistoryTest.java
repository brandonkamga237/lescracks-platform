package com.brandonkamga.lescracks.stats.infra;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyInt;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

import com.brandonkamga.lescracks.stats.domain.port.AudienceHistory.Period;
import com.brandonkamga.lescracks.stats.domain.port.AudienceHistory.Reading;
import com.fasterxml.jackson.databind.ObjectMapper;

import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import java.time.Instant;
import java.util.List;
import java.util.Map;

class UmamiAudienceHistoryTest {

    private final UmamiClient umami = mock(UmamiClient.class);
    private final UmamiAudienceHistory history = new UmamiAudienceHistory(umami);
    private final List<Period> week = List.of(new Period(Instant.EPOCH, Instant.EPOCH.plusSeconds(604800)));

    @Test
    @DisplayName("a period adds up its article pages and its complete reads, nothing else")
    void readings() throws Exception {
        ObjectMapper json = new ObjectMapper();
        when(umami.isEnabled()).thenReturn(true);
        when(umami.metrics(eq("url"), any(), any(), anyInt())).thenReturn(json.readTree(
                "[{\"x\":\"/blog/a\",\"y\":4},{\"x\":\"/ressources/b\",\"y\":2},{\"x\":\"/blog\",\"y\":9},{\"x\":\"/\",\"y\":50}]"));
        when(umami.metrics(eq("event"), any(), any(), anyInt())).thenReturn(json.readTree(
                "[{\"x\":\"Article lu en entier\",\"y\":3},{\"x\":\"Partage\",\"y\":7}]"));

        assertThat(history.readings(week)).contains(List.of(new Reading(6, 3)));
    }

    @Test
    @DisplayName("each article adds up its openings under both addresses and its complete reads")
    void articles() throws Exception {
        ObjectMapper json = new ObjectMapper();
        when(umami.isEnabled()).thenReturn(true);
        when(umami.metrics(eq("url"), any(), any(), anyInt())).thenReturn(json.readTree(
                "[{\"x\":\"/blog/a\",\"y\":4},{\"x\":\"/ressources/a\",\"y\":2},{\"x\":\"/blog\",\"y\":9}]"));
        when(umami.eventValues(eq("Article lu en entier"), eq("article"), any(), any())).thenReturn(json.readTree(
                "[{\"value\":\"a\",\"total\":3}]"));

        assertThat(history.articles(week.getFirst())).contains(Map.of("a", new Reading(6, 3)));
    }

    @Test
    @DisplayName("an audience that is off or failing reads as unknown, not as zero")
    void unavailable() {
        assertThat(history.readings(week)).isEmpty();

        when(umami.isEnabled()).thenReturn(true);
        when(umami.metrics(any(), any(), any(), anyInt())).thenThrow(new IllegalStateException("down"));
        assertThat(history.readings(week)).isEmpty();
    }
}
