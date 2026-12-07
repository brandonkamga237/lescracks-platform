package com.brandonkamga.lescracks.content.api.dto;

import com.brandonkamga.lescracks.content.application.TutorialDraft;
import com.brandonkamga.lescracks.content.domain.model.TutorialStatus;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.time.Instant;
import java.util.Set;

public record TutorialRequest(
        @NotBlank @Size(max = 200) String title,
        @NotBlank String description,
        @NotNull(message = "Choisis une catégorie.") Long categoryId,
        Set<Long> tagIds,
        @NotBlank @Size(max = 1000) String youtubeUrl,
        Integer durationMinutes,
        Instant publishedAt,
        TutorialStatus status,
        @Size(max = 1000) String coverImage) {

    public TutorialDraft toDraft() {
        return new TutorialDraft(title, description, categoryId, tagIds, youtubeUrl, durationMinutes, publishedAt, status, coverImage);
    }
}
