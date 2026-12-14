package com.brandonkamga.lescracks.stats.application;

import com.brandonkamga.lescracks.stats.domain.model.ArticlePerformance;

import java.util.List;

/** The published articles ranked by how well they hold their readers, over the last ninety days. */
public interface ContentPerformanceService {

    Performance performance();

    /** {@code share} is the whole blog's; empty articles with {@code audienceAvailable} false. */
    record Performance(boolean audienceAvailable, double share, List<ArticlePerformance> articles) {
    }
}
