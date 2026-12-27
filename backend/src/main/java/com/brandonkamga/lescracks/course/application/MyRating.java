package com.brandonkamga.lescracks.course.application;

/** Where a member stands with the rating of a course. open says whether they may rate it; stars is null until they did. */
public record MyRating(boolean open, Integer stars, String comment) {

    public static final MyRating CLOSED = new MyRating(false, null, "");
}
