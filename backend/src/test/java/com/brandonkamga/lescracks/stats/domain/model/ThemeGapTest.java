package com.brandonkamga.lescracks.stats.domain.model;

import static org.assertj.core.api.Assertions.assertThat;

import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import java.util.List;
import java.util.Map;

class ThemeGapTest {

    @Test
    @DisplayName("themes are ranked by members waiting per article, and limited")
    void rank() {
        Map<Long, String> themes = Map.of(1L, "IA", 2L, "DevOps", 3L, "Sécurité");

        List<ThemeGap> gaps = ThemeGap.rank(themes, Map.of(1L, 18L, 2L, 30L, 3L, 9L, 99L, 40L), Map.of(2L, 4L, 3L, 1L), 2);

        assertThat(gaps).containsExactly(new ThemeGap("IA", 18, 0), new ThemeGap("DevOps", 30, 4));
    }
}
