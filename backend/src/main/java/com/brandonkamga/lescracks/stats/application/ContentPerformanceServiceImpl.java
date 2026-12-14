package com.brandonkamga.lescracks.stats.application;

import com.brandonkamga.lescracks.account.application.AccountStatistics;
import com.brandonkamga.lescracks.content.application.ContentStatistics;
import com.brandonkamga.lescracks.stats.domain.model.ArticlePerformance;
import com.brandonkamga.lescracks.stats.domain.port.AudienceHistory;

import java.time.Clock;
import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.List;
import java.util.Map;

public class ContentPerformanceServiceImpl implements ContentPerformanceService {

    private static final int DAYS = 90;
    private static final int LANDING_PAGES = 500;

    private final ContentStatistics content;
    private final AccountStatistics accounts;
    private final AudienceHistory audience;
    private final Clock clock;

    public ContentPerformanceServiceImpl(ContentStatistics content, AccountStatistics accounts, AudienceHistory audience, Clock clock) {
        this.content = content;
        this.accounts = accounts;
        this.audience = audience;
        this.clock = clock;
    }

    @Override
    public Performance performance() {
        Instant now = clock.instant();
        Instant since = now.minus(DAYS, ChronoUnit.DAYS);
        var readings = audience.articles(new AudienceHistory.Period(since, now));
        if (readings.isEmpty()) return new Performance(false, 0, List.of());

        Map<String, AudienceHistory.Reading> read = readings.get();
        Map<String, Long> landed = accounts.signupsByLandingPage(since, LANDING_PAGES);
        List<ArticlePerformance.Reading> articles = content.articlesBySlug(content.publishedSlugsBefore(now)).stream()
                .map(article -> {
                    AudienceHistory.Reading reading = read.getOrDefault(article.slug(), new AudienceHistory.Reading(0, 0));
                    return new ArticlePerformance.Reading(article.slug(), article.title(), reading.views(), reading.completions(),
                            landed.getOrDefault("/blog/" + article.slug(), 0L));
                })
                .toList();
        return new Performance(true, ArticlePerformance.share(articles), ArticlePerformance.rank(articles));
    }
}
