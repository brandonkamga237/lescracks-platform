package com.brandonkamga.lescracks.course.infra.config;

import com.brandonkamga.lescracks.account.application.AccountDirectory;
import com.brandonkamga.lescracks.course.application.CourseAuthoringService;
import com.brandonkamga.lescracks.course.application.CourseAuthoringServiceImpl;
import com.brandonkamga.lescracks.course.application.CourseReadingService;
import com.brandonkamga.lescracks.course.application.CourseReviewService;
import com.brandonkamga.lescracks.course.application.CourseStatisticsService;
import com.brandonkamga.lescracks.course.application.CourseStatisticsServiceImpl;
import com.brandonkamga.lescracks.course.application.QuestionReportingService;
import com.brandonkamga.lescracks.course.application.QuestionReportingServiceImpl;
import com.brandonkamga.lescracks.course.application.CourseReviewServiceImpl;
import com.brandonkamga.lescracks.course.application.CourseReadingServiceImpl;
import com.brandonkamga.lescracks.course.domain.port.CourseEvents;
import com.brandonkamga.lescracks.course.domain.port.CourseStore;
import com.brandonkamga.lescracks.course.application.CourseMarkdownService;
import com.brandonkamga.lescracks.course.application.CourseMarkdownServiceImpl;
import com.brandonkamga.lescracks.course.application.CourseRatingService;
import com.brandonkamga.lescracks.course.application.CourseRatingServiceImpl;
import com.brandonkamga.lescracks.course.application.CourseReceptionService;
import com.brandonkamga.lescracks.course.application.CourseReceptionServiceImpl;
import com.brandonkamga.lescracks.course.application.LessonPageService;
import com.brandonkamga.lescracks.course.application.LessonPageServiceImpl;
import com.brandonkamga.lescracks.course.domain.port.CourseRatings;
import com.brandonkamga.lescracks.course.domain.port.LessonStore;
import com.brandonkamga.lescracks.course.domain.port.ProgressStore;
import com.brandonkamga.lescracks.course.domain.port.QuestionStore;
import com.brandonkamga.lescracks.course.domain.port.QuestionReports;
import com.brandonkamga.lescracks.course.domain.port.QuestionStatistics;
import com.brandonkamga.lescracks.course.domain.port.ReviewStore;
import com.brandonkamga.lescracks.shared.config.TransactionalServices;
import com.brandonkamga.lescracks.engagement.application.EngagementCounts;
import com.brandonkamga.lescracks.engagement.application.EngagementStatistics;
import com.brandonkamga.lescracks.taxonomy.application.TaxonomyService;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

import java.time.Clock;

@Configuration
public class CourseServices {

    @Bean
    CourseAuthoringService courseAuthoringService(TransactionalServices transactional, CourseStore courses, LessonStore lessons, TaxonomyService taxonomy,
                                                 EngagementCounts engagement) {
        return transactional.wrap(CourseAuthoringService.class, new CourseAuthoringServiceImpl(courses, lessons, taxonomy, engagement, Clock.systemUTC()));
    }

    @Bean
    LessonPageService lessonPageService(TransactionalServices transactional, LessonStore lessons, QuestionStore questions) {
        return transactional.wrap(LessonPageService.class, new LessonPageServiceImpl(lessons, questions, Clock.systemUTC()));
    }

    @Bean
    CourseMarkdownService courseMarkdownService(TransactionalServices transactional, CourseAuthoringService authoring, LessonStore lessons, QuestionStore questions) {
        return transactional.wrap(CourseMarkdownService.class, new CourseMarkdownServiceImpl(authoring, lessons, questions, Clock.systemUTC()));
    }

    @Bean
    CourseReadingService courseReadingService(TransactionalServices transactional, CourseStore courses, LessonStore lessons, QuestionStore questions,
                                              ProgressStore progress, ReviewStore review, CourseRatings ratings, TaxonomyService taxonomy,
                                              AccountDirectory accounts, CourseEvents events) {
        return transactional.wrap(CourseReadingService.class, new CourseReadingServiceImpl(courses, lessons, questions, progress, review, ratings, taxonomy, accounts, events, Clock.systemUTC()));
    }

    @Bean
    CourseReviewService courseReviewService(TransactionalServices transactional, ReviewStore review, QuestionStore questions, ProgressStore progress, AccountDirectory accounts) {
        return transactional.wrap(CourseReviewService.class, new CourseReviewServiceImpl(review, questions, progress, accounts, Clock.systemUTC()));
    }

    @Bean
    QuestionReportingService questionReportingService(TransactionalServices transactional, QuestionStore questions, QuestionReports reports, AccountDirectory accounts) {
        return transactional.wrap(QuestionReportingService.class, new QuestionReportingServiceImpl(questions, reports, accounts, Clock.systemUTC()));
    }

    @Bean
    CourseStatisticsService courseStatisticsService(TransactionalServices transactional, CourseStore courses, LessonStore lessons, QuestionStore questions,
                                                    QuestionStatistics statistics) {
        return transactional.wrap(CourseStatisticsService.class, new CourseStatisticsServiceImpl(courses, lessons, questions, statistics));
    }

    @Bean
    CourseRatingService courseRatingService(TransactionalServices transactional, CourseStore courses, ProgressStore progress, CourseRatings ratings, AccountDirectory accounts) {
        return transactional.wrap(CourseRatingService.class, new CourseRatingServiceImpl(courses, progress, ratings, accounts, Clock.systemUTC()));
    }

    @Bean
    CourseReceptionService courseReceptionService(TransactionalServices transactional, CourseStore courses, LessonStore lessons, QuestionStatistics statistics,
                                                  CourseRatings ratings, EngagementStatistics engagement, AccountDirectory accounts) {
        return transactional.wrap(CourseReceptionService.class, new CourseReceptionServiceImpl(courses, lessons, statistics, ratings, engagement, accounts, Clock.systemUTC()));
    }
}
