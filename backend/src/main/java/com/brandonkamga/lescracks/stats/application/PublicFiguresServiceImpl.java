package com.brandonkamga.lescracks.stats.application;

import com.brandonkamga.lescracks.account.application.AccountStatistics;
import com.brandonkamga.lescracks.account.domain.model.AccountStatus;
import com.brandonkamga.lescracks.content.application.ContentStatistics;
import com.brandonkamga.lescracks.content.domain.model.ArticleStatus;
import com.brandonkamga.lescracks.course.application.CourseReadingService;
import com.brandonkamga.lescracks.exam.application.ExamCatalogService;
import com.brandonkamga.lescracks.shared.paging.PageQuery;

public class PublicFiguresServiceImpl implements PublicFiguresService {

    private static final PageQuery COUNT_ONLY = new PageQuery(0, 1);

    private final AccountStatistics accounts;
    private final ContentStatistics content;
    private final CourseReadingService courses;
    private final ExamCatalogService exams;

    public PublicFiguresServiceImpl(AccountStatistics accounts, ContentStatistics content, CourseReadingService courses, ExamCatalogService exams) {
        this.accounts = accounts;
        this.content = content;
        this.courses = courses;
        this.exams = exams;
    }

    @Override
    public PublicFigures findFigures() {
        long members = accounts.membersByStatus().getOrDefault(AccountStatus.ACTIVE.name(), 0L);
        return new PublicFigures(members - members % 10,
                content.articlesByStatus().getOrDefault(ArticleStatus.PUBLISHED.name(), 0L),
                courses.searchCourses(null, null, null, COUNT_ONLY, null).courses().total(),
                exams.searchExams(null, null, COUNT_ONLY).exams().total());
    }
}
