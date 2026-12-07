package com.brandonkamga.lescracks.content.application;

import com.brandonkamga.lescracks.content.domain.model.TutorialStatus;

import java.time.Instant;

public record TutorialDraft(String title, String description, String guest, String youtubeUrl, Integer durationMinutes,
                        Instant publishedAt, TutorialStatus status, String coverImage) {
}
