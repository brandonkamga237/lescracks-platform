package com.brandonkamga.lescracks.exam.api.dto;

import com.brandonkamga.lescracks.exam.domain.model.ExamSummary;

import java.time.Instant;

public record ExamSummaryResponse(Long id, String slug, String title, Integer publishedNumber, boolean hasDraft,
                                  Instant updatedAt) {

    public static ExamSummaryResponse of(ExamSummary summary) {
        return new ExamSummaryResponse(summary.id(), summary.slug(), summary.title(), summary.publishedNumber(),
                summary.hasDraft(), summary.updatedAt());
    }
}
