package com.brandonkamga.lescracks.course.domain.model;

/** The rating of a course over its members. average is null until somebody rated it: a new course has no figure to show. */
public record RatingFigures(Double average, int count) {

    public static final RatingFigures NONE = new RatingFigures(null, 0);
}
