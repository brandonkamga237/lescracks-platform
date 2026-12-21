package com.brandonkamga.lescracks.course.infra.config;

import com.brandonkamga.lescracks.account.application.AccountDirectory;
import com.brandonkamga.lescracks.course.application.CourseAuthoringService;
import com.brandonkamga.lescracks.course.application.CourseAuthoringServiceImpl;
import com.brandonkamga.lescracks.course.application.CourseReadingService;
import com.brandonkamga.lescracks.course.application.CourseReviewService;
import com.brandonkamga.lescracks.course.application.CourseReviewServiceImpl;
import com.brandonkamga.lescracks.course.application.CourseReadingServiceImpl;
import com.brandonkamga.lescracks.course.domain.port.CourseStore;
import com.brandonkamga.lescracks.course.application.CourseMarkdownService;
import com.brandonkamga.lescracks.course.application.CourseMarkdownServiceImpl;
import com.brandonkamga.lescracks.course.application.LessonPageService;
import com.brandonkamga.lescracks.course.application.LessonPageServiceImpl;
import com.brandonkamga.lescracks.course.domain.port.LessonStore;
import com.brandonkamga.lescracks.course.domain.port.ProgressStore;
import com.brandonkamga.lescracks.course.domain.port.QuestionStore;
import com.brandonkamga.lescracks.course.domain.port.ReviewStore;
import com.brandonkamga.lescracks.shared.config.TransactionalServices;
import com.brandonkamga.lescracks.engagement.application.EngagementCounts;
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
                                              ProgressStore progress, ReviewStore review, TaxonomyService taxonomy, AccountDirectory accounts) {
        return transactional.wrap(CourseReadingService.class, new CourseReadingServiceImpl(courses, lessons, questions, progress, review, taxonomy, accounts, Clock.systemUTC()));
    }

    @Bean
    CourseReviewService courseReviewService(TransactionalServices transactional, ReviewStore review, QuestionStore questions, ProgressStore progress, AccountDirectory accounts) {
        return transactional.wrap(CourseReviewService.class, new CourseReviewServiceImpl(review, questions, progress, accounts, Clock.systemUTC()));
    }
}
