package com.brandonkamga.lescracks.content.api.dto;

import com.brandonkamga.lescracks.content.domain.model.Tutorial;
import com.brandonkamga.lescracks.content.domain.model.TutorialStatus;

import java.time.Instant;

public record TutorialResponse(
        Long id,
        String title,
        String description,
        String guest,
        String youtubeUrl,
        Integer durationMinutes,
        Instant publishedAt,
        TutorialStatus status,
        Instant createdAt,
        Instant updatedAt,
        String coverImage) {

    public static TutorialResponse of(Tutorial tutorial) {
        return new TutorialResponse(tutorial.getId(), tutorial.getTitle(), tutorial.getDescription(), tutorial.getGuest(), tutorial.getYoutubeUrl(),
                tutorial.getDurationMinutes(), tutorial.getPublishedAt(), tutorial.getStatus(), tutorial.getCreatedAt(), tutorial.getUpdatedAt(),
                tutorial.getCoverImage());
    }
}
