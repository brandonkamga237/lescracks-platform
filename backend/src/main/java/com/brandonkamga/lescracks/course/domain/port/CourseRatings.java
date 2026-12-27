package com.brandonkamga.lescracks.course.domain.port;

import com.brandonkamga.lescracks.course.domain.model.CourseRating;
import com.brandonkamga.lescracks.course.domain.model.FeedbackSearch;
import com.brandonkamga.lescracks.course.domain.model.RatingFigures;
import com.brandonkamga.lescracks.shared.paging.PageQuery;
import com.brandonkamga.lescracks.shared.paging.Paged;

import java.util.Collection;
import java.util.Map;
import java.util.Optional;

public interface CourseRatings {

    /** One rating per member and course: a second one replaces the first. */
    void save(CourseRating rating);

    Optional<CourseRating> find(Long courseId, Long accountId);

    /** One query whatever the number of courses; one nobody rated is absent. */
    Map<Long, RatingFigures> figures(Collection<Long> courseIds);

    /** How many members gave each number of stars; a number nobody gave is absent. */
    Map<Integer, Integer> spread(Long courseId);

    /** The latest first. */
    Paged<CourseRating> search(FeedbackSearch search, PageQuery page);
}
