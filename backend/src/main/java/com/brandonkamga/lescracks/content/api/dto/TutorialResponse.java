package com.brandonkamga.lescracks.content.api.dto;

import com.brandonkamga.lescracks.content.application.TutorialView;
import com.brandonkamga.lescracks.content.domain.model.TutorialStatus;

import java.time.Instant;
import java.util.List;
import java.util.Set;

public record TutorialResponse(
        Long id,
        String slug,
        String title,
        String description,
        Long categoryId,
        String categoryName,
        List<String> tags,
        Set<Long> tagIds,
        String youtubeUrl,
        Integer durationMinutes,
        Instant publishedAt,
        TutorialStatus status,
        Instant createdAt,
        Instant updatedAt,
        String coverImage) {

    public static TutorialResponse of(TutorialView view) {
        var tutorial = view.tutorial();
        return new TutorialResponse(tutorial.getId(), tutorial.getSlug(), tutorial.getTitle(), tutorial.getDescription(),
                tutorial.getCategoryId(), view.category() == null ? null : view.category().getName(), view.tags(),
                tutorial.getTagIds(), tutorial.getYoutubeUrl(), tutorial.getDurationMinutes(), tutorial.getPublishedAt(),
                tutorial.getStatus(), tutorial.getCreatedAt(), tutorial.getUpdatedAt(), tutorial.getCoverImage());
    }
}
