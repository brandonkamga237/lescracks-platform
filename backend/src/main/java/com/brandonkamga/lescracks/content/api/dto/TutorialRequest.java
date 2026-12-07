package com.brandonkamga.lescracks.content.api.dto;

import com.brandonkamga.lescracks.content.application.TutorialDraft;
import com.brandonkamga.lescracks.content.domain.model.TutorialStatus;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

import java.time.Instant;

public record TutorialRequest(
        @NotBlank @Size(max = 200) String title,
        @NotBlank String description,
        @Size(max = 160) String guest,
        @NotBlank @Size(max = 1000) String youtubeUrl,
        Integer durationMinutes,
        Instant publishedAt,
        TutorialStatus status,
        @Size(max = 1000) String coverImage) {

    public TutorialDraft toDraft() {
        return new TutorialDraft(title, description, guest, youtubeUrl, durationMinutes, publishedAt, status, coverImage);
    }
}
