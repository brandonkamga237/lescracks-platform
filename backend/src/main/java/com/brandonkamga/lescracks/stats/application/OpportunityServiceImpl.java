package com.brandonkamga.lescracks.stats.application;

import com.brandonkamga.lescracks.content.application.ContentStatistics;
import com.brandonkamga.lescracks.member.application.MemberStatistics;
import com.brandonkamga.lescracks.stats.domain.model.ThemeGap;
import com.brandonkamga.lescracks.stats.domain.port.AudienceHistory;
import com.brandonkamga.lescracks.taxonomy.application.TaxonomyService;
import com.brandonkamga.lescracks.taxonomy.domain.model.Category;

import java.time.Clock;
import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.HashMap;
import java.util.Map;
import java.util.stream.Collectors;

public class OpportunityServiceImpl implements OpportunityService {

    private final MemberStatistics members;
    private final ContentStatistics content;
    private final TaxonomyService taxonomy;
    private final AudienceHistory audience;
    private final Clock clock;

    public OpportunityServiceImpl(MemberStatistics members, ContentStatistics content, TaxonomyService taxonomy,
                                  AudienceHistory audience, Clock clock) {
        this.members = members;
        this.content = content;
        this.taxonomy = taxonomy;
        this.audience = audience;
        this.clock = clock;
    }

    @Override
    public Opportunities opportunities() {
        Instant now = clock.instant();
        Map<Long, String> names = taxonomy.listCategories().stream()
                .collect(Collectors.toMap(Category::getId, Category::getName));
        var readings = audience.articles(new AudienceHistory.Period(now.minus(90, ChronoUnit.DAYS), now));

        Map<String, long[]> read = new HashMap<>();
        readings.ifPresent(bySlug -> content.articlesBySlug(content.publishedSlugsBefore(now)).forEach(article -> {
            AudienceHistory.Reading reading = bySlug.get(article.slug());
            String theme = names.get(article.categoryId());
            if (reading == null || theme == null) return;
            long[] totals = read.computeIfAbsent(theme, ignored -> new long[2]);
            totals[0] += reading.views();
            totals[1] += Math.min(reading.completions(), reading.views());
        }));

        return new Opportunities(readings.isPresent(),
                ThemeGap.rank(names, members.byInterest(), content.publishedArticlesByCategory(), names.size()).stream()
                        .map(gap -> {
                            long[] totals = read.getOrDefault(gap.theme(), new long[2]);
                            return new Theme(gap.theme(), gap.interested(), gap.articles(), totals[0], totals[1]);
                        })
                        .toList());
    }
}
