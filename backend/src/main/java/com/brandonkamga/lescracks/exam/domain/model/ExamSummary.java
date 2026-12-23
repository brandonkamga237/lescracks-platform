package com.brandonkamga.lescracks.exam.domain.model;

import java.time.Instant;

/** A line of the list of exams. {@code publishedNumber} is absent while nothing was published. */
public record ExamSummary(Long id, String slug, String title, Integer publishedNumber, boolean hasDraft, Instant updatedAt, boolean retired,
                          ExamActivity activity) {
}
