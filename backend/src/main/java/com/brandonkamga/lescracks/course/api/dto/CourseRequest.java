package com.brandonkamga.lescracks.course.api.dto;

import com.brandonkamga.lescracks.course.application.CourseDraft;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

import java.util.List;

public record CourseRequest(
        @NotBlank(message = "Donne un titre au cours.") @Size(max = 160, message = "Le titre dépasse 160 caractères.") String title,
        @Size(max = 600, message = "Le résumé dépasse 600 caractères.") String summary,
        @Size(max = 300, message = "Les prérequis dépassent 300 caractères.") String prerequisites,
        @Size(max = 1000) String coverImage,
        Long categoryId,
        @Size(max = 20, message = "Un cours porte 20 étiquettes au plus.") List<Long> tagIds,
        Long nextCourseId) {

    public CourseDraft toDraft() {
        return new CourseDraft(title, summary, prerequisites, coverImage, categoryId, tagIds, nextCourseId);
    }
}
