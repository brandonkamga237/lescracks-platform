package com.brandonkamga.lescracks.stats.infra.config;

import com.brandonkamga.lescracks.account.application.AccountDirectory;
import com.brandonkamga.lescracks.account.application.AccountStatistics;
import com.brandonkamga.lescracks.course.application.CourseReadingService;
import com.brandonkamga.lescracks.engagement.application.EngagementStatistics;
import com.brandonkamga.lescracks.content.application.ContentStatistics;
import com.brandonkamga.lescracks.exam.application.ExamCatalogService;
import com.brandonkamga.lescracks.event.application.EventStatistics;
import com.brandonkamga.lescracks.member.application.MemberStatistics;
import com.brandonkamga.lescracks.newsletter.application.NewsletterStatistics;
import com.brandonkamga.lescracks.stats.application.ContentPerformanceService;
import com.brandonkamga.lescracks.stats.application.ContentPerformanceServiceImpl;
import com.brandonkamga.lescracks.stats.application.ActivationService;
import com.brandonkamga.lescracks.stats.application.ActivationServiceImpl;
import com.brandonkamga.lescracks.stats.application.DataQualityService;
import com.brandonkamga.lescracks.stats.application.DataQualityServiceImpl;
import com.brandonkamga.lescracks.stats.application.OpportunityService;
import com.brandonkamga.lescracks.stats.application.OpportunityServiceImpl;
import com.brandonkamga.lescracks.stats.application.DashboardService;
import com.brandonkamga.lescracks.stats.application.DashboardServiceImpl;
import com.brandonkamga.lescracks.stats.application.MemberLifecycleService;
import com.brandonkamga.lescracks.stats.application.MemberLifecycleServiceImpl;
import com.brandonkamga.lescracks.stats.application.PublicFiguresService;
import com.brandonkamga.lescracks.stats.application.PublicFiguresServiceImpl;
import com.brandonkamga.lescracks.stats.domain.port.AudienceHistory;
import com.brandonkamga.lescracks.taxonomy.application.TaxonomyService;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

import java.time.Clock;

@Configuration
public class DashboardConfig {

    @Bean
    ActivationService activationService(AccountStatistics statistics, AccountDirectory accounts, MemberStatistics members,
                                        EngagementStatistics engagement) {
        return new ActivationServiceImpl(statistics, accounts, members, engagement, Clock.systemUTC());
    }

    // Both read the audience over the network: no transaction around them either.
    @Bean
    DataQualityService dataQualityService(AccountStatistics accounts, AudienceHistory audience) {
        return new DataQualityServiceImpl(accounts, audience, Clock.systemUTC());
    }

    @Bean
    OpportunityService opportunityService(MemberStatistics members, ContentStatistics content, TaxonomyService taxonomy,
                                          AudienceHistory audience) {
        return new OpportunityServiceImpl(members, content, taxonomy, audience, Clock.systemUTC());
    }

    @Bean
    MemberLifecycleService memberLifecycleService(AccountStatistics statistics, AccountDirectory accounts) {
        return new MemberLifecycleServiceImpl(statistics, accounts, Clock.systemUTC());
    }

    // Also outside any transaction, for the same reason: the audience is read over the network.
    @Bean
    ContentPerformanceService contentPerformanceService(ContentStatistics content, AccountStatistics accounts, AudienceHistory audience) {
        return new ContentPerformanceServiceImpl(content, accounts, audience, Clock.systemUTC());
    }

    // Not wrapped in a transaction on purpose: it reads the audience over the network, and no
    // database connection should be held while it waits. Each figure is one independent read.
    @Bean
    DashboardService dashboardService(AccountStatistics accounts, MemberStatistics members, ContentStatistics content,
                                      EventStatistics events, NewsletterStatistics newsletter, TaxonomyService taxonomy,
                                      AudienceHistory audience) {
        return new DashboardServiceImpl(accounts, members, content, events, newsletter, taxonomy, audience, Clock.systemUTC());
    }

    @Bean
    PublicFiguresService publicFiguresService(AccountStatistics accounts, ContentStatistics content, CourseReadingService courses,
                                              ExamCatalogService exams) {
        return new PublicFiguresServiceImpl(accounts, content, courses, exams);
    }
}
