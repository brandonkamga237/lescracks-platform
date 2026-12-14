package com.brandonkamga.lescracks.stats.domain.model;

import static org.assertj.core.api.Assertions.assertThat;

import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import java.util.List;

class ArticlePerformanceTest {

    private static ArticlePerformance.Reading reading(String slug, long opened, long completed) {
        return new ArticlePerformance.Reading(slug, slug, opened, completed, 0);
    }

    @Test
    @DisplayName("two readers out of two do not pass forty out of fifty")
    void smallSamples() {
        List<ArticlePerformance> ranked = ArticlePerformance.rank(List.of(
                reading("tiny", 2, 2), reading("solid", 50, 40), reading("weak", 40, 4)));

        assertThat(ranked).extracting(ArticlePerformance::slug).containsExactly("solid", "tiny", "weak");
    }

    @Test
    @DisplayName("an article nobody opened sits at the blog's share, and finished reads never exceed openings")
    void edges() {
        List<ArticlePerformance.Reading> readings = List.of(reading("read", 10, 12), reading("new", 0, 0));

        assertThat(ArticlePerformance.share(readings)).isEqualTo(1.0);
        assertThat(ArticlePerformance.rank(readings)).extracting(ArticlePerformance::estimate).containsExactly(1.0, 1.0);
        assertThat(ArticlePerformance.share(List.of())).isZero();
    }
}
