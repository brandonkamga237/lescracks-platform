package com.brandonkamga.lescracks.course.api.dto;

import com.brandonkamga.lescracks.course.domain.model.RatingFigures;

/** average stays null until a member rated the course. */
public record RatingResponse(Double average, int count) {

    public static RatingResponse of(RatingFigures figures) {
        return new RatingResponse(figures.average(), figures.count());
    }
}
