package com.brandonkamga.lescracks.course.application;

import java.util.List;

/** The spaced review of a signed-in member: the questions they answered come back at growing intervals. */
public interface CourseReviewService {

    ReviewSession requireSession(String email);

    /**
     * Checks a try like in a lesson. Only the first try on a card moves it between boxes: a second
     * try, after the answer was missed, would otherwise turn a miss into a promotion.
     */
    AnswerResult answer(String email, Long questionId, List<Integer> choices, int attempt);
}
