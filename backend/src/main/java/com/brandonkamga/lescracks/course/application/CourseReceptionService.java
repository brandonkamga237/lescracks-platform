package com.brandonkamga.lescracks.course.application;

import com.brandonkamga.lescracks.course.domain.model.FeedbackSearch;
import com.brandonkamga.lescracks.shared.paging.PageQuery;
import com.brandonkamga.lescracks.shared.paging.Paged;

import java.util.List;

/** What the team follows about its courses: the people who open them and what they say. */
public interface CourseReceptionService {

    /** One line per course that was opened or rated. */
    List<CourseReception.Line> listFigures();

    CourseReception requireReception(Long courseId);

    Paged<CourseReception.Feedback> searchFeedback(FeedbackSearch search, PageQuery page);
}
