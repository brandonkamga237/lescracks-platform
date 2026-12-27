package com.brandonkamga.lescracks.course.api.dto;

import com.brandonkamga.lescracks.course.application.MyRating;

public record MyRatingResponse(boolean open, Integer stars, String comment) {

    public static MyRatingResponse of(MyRating rating) {
        return new MyRatingResponse(rating.open(), rating.stars(), rating.comment());
    }
}
