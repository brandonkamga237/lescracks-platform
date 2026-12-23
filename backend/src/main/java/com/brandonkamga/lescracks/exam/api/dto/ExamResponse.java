package com.brandonkamga.lescracks.exam.api.dto;

import com.brandonkamga.lescracks.exam.application.ExamDetail;
import com.brandonkamga.lescracks.exam.domain.model.VersionStatus;

import java.time.Instant;
import java.util.List;

/** An exam as the editor shows it, expected answers included: for the team only. */
public record ExamResponse(Long id,
                           String slug,
                           String title,
                           Long categoryId,
                           List<Long> tagIds,
                           int versionNumber,
                           VersionStatus status,
                           Integer publishedNumber,
                           boolean retired,
                           PresentationBody presentation,
                           RulesBody rules,
                           List<StepBody> steps,
                           Instant updatedAt) {

    public static ExamResponse of(ExamDetail detail) {
        var exam = detail.exam();
        var version = detail.version();
        return new ExamResponse(exam.getId(), exam.getSlug(), exam.getTitle(), exam.getCategoryId(), exam.getTagIds().stream().sorted().toList(), version.getNumber(), version.getStatus(),
                detail.publishedNumber(), exam.isRetired(), PresentationBody.of(version.getPresentation()), RulesBody.of(version.getRules()),
                version.getContent().steps().stream().map(StepBody::of).toList(), version.getUpdatedAt());
    }
}
