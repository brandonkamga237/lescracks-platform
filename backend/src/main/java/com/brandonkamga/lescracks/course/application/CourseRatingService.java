package com.brandonkamga.lescracks.course.application;

/** How a member says what they think of a course. */
public interface CourseRatingService {

    /** Closed for an administrator, and for a member who has not started the course. */
    MyRating findMine(String slug, String email);

    /** Rating again replaces the first. */
    MyRating rate(String slug, int stars, String comment, String email);
}
