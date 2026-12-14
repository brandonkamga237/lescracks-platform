package com.brandonkamga.lescracks.stats.infra.config;

import com.brandonkamga.lescracks.account.application.AccountStatistics;
import com.brandonkamga.lescracks.content.application.ContentStatistics;
import com.brandonkamga.lescracks.event.application.EventStatistics;
import com.brandonkamga.lescracks.member.application.MemberStatistics;
import com.brandonkamga.lescracks.newsletter.application.NewsletterStatistics;
import com.brandonkamga.lescracks.stats.application.DashboardService;
import com.brandonkamga.lescracks.stats.application.DashboardServiceImpl;
import com.brandonkamga.lescracks.stats.domain.port.AudienceHistory;
import com.brandonkamga.lescracks.taxonomy.application.TaxonomyService;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

import java.time.Clock;

@Configuration
public class DashboardConfig {

    // Not wrapped in a transaction on purpose: it reads the audience over the network, and no
    // database connection should be held while it waits. Each figure is one independent read.
    @Bean
    DashboardService dashboardService(AccountStatistics accounts, MemberStatistics members, ContentStatistics content,
                                      EventStatistics events, NewsletterStatistics newsletter, TaxonomyService taxonomy,
                                      AudienceHistory audience) {
        return new DashboardServiceImpl(accounts, members, content, events, newsletter, taxonomy, audience, Clock.systemUTC());
    }
}
