package com.brandonkamga.lescracks.exam.api.dto;

import com.brandonkamga.lescracks.exam.application.ExamCard;

import java.util.List;

/** A line of the list: what helps choose an exam, nothing of its content. */
public record ExamCardResponse(String slug, String title, String summary, String cover, String theme, List<String> tags,
                               List<String> skills, int durationMinutes, int passPercent, long participants) {

    public static ExamCardResponse of(ExamCard card) {
        var exam = card.exam().exam();
        var version = card.exam().version();
        return new ExamCardResponse(exam.getSlug(), exam.getTitle(), version.getPresentation().summary(), version.getPresentation().cover(),
                card.theme(), card.tags(), version.getPresentation().skills(), version.getRules().durationMinutes(), version.getRules().passPercent(), card.participants());
    }
}
