package com.brandonkamga.lescracks.exam.api.dto;

import com.brandonkamga.lescracks.exam.domain.model.ExamResult;
import com.brandonkamga.lescracks.exam.domain.model.StepResult;

import java.time.Instant;
import java.util.List;

/** A published result: the score, whether it passes, and how each step went. Never the answers. */
public record ExamResultBody(int points, int maxPoints, int percent, boolean passed, boolean distinction, List<StepResult> steps,
                             Instant publishedAt, Instant reviewRequestedAt) {

    public static ExamResultBody of(ExamResult result) {
        return result == null ? null : new ExamResultBody(result.points(), result.maxPoints(), result.percent(), result.passed(), result.distinction(),
                result.steps(), result.publishedAt(), result.reviewRequestedAt());
    }
}
