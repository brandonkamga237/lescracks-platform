package com.brandonkamga.lescracks.course.application;

import com.brandonkamga.lescracks.course.domain.model.CourseRating;
import com.brandonkamga.lescracks.course.domain.model.RatingFigures;
import com.brandonkamga.lescracks.engagement.application.Readership;

import java.util.Map;

/** How a course is received: who opened it, how far they went, and what they thought of it. */
public record CourseReception(Readership readers, int started, int finished, RatingFigures rating, Map<Integer, Integer> stars) {

    /** The figures of one course in the list of all of them. */
    public record Line(Long courseId, int readers, RatingFigures rating) {
    }

    /** A rating with the names the team reads it by. */
    public record Feedback(CourseRating rating, String courseTitle, String memberName, String memberEmail) {
    }
}
