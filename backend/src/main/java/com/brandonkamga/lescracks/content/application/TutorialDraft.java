package com.brandonkamga.lescracks.content.application;

import com.brandonkamga.lescracks.content.domain.model.TutorialStatus;

import java.time.Instant;
import java.util.Collection;

public record TutorialDraft(String title, String description, Long categoryId, Collection<Long> tagIds, String youtubeUrl,
                            Integer durationMinutes, Instant publishedAt, TutorialStatus status, String coverImage) {
}
