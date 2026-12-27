package com.brandonkamga.lescracks.course.api.dto;

import com.brandonkamga.lescracks.course.application.CourseCard;

import java.util.List;

public record CourseCardResponse(String slug, String title, String summary, String coverImage, String theme, List<String> tags, int lessons, Integer done, RatingResponse rating) {

    public static CourseCardResponse of(CourseCard card) {
        return new CourseCardResponse(card.course().getSlug(), card.course().getTitle(), card.course().getSummary(), card.course().getCoverImage(),
                card.theme(), card.tags(), card.lessons(), card.done(), RatingResponse.of(card.rating()));
    }
}
