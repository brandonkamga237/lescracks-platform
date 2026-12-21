package com.brandonkamga.lescracks.exam.domain.model;

import java.time.Instant;

/** The team published an attempt's result; a pass is what a certificate is issued for. */
public record ExamResultPublished(Long accountId, Long examId, String examTitle, Long attemptId, boolean passed, boolean distinction,
                                  int percent, Instant publishedAt) {
}
