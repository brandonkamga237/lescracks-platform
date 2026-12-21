package com.brandonkamga.lescracks.course.api.dto;

import com.brandonkamga.lescracks.course.application.LessonPageDraft;
import com.brandonkamga.lescracks.course.domain.model.LessonContent;

import jakarta.validation.constraints.Size;

public record LessonPageRequest(
        @Size(max = LessonContent.MAX_URL, message = "L’adresse de la vidéo est trop longue.") String videoUrl,
        @Size(max = LessonContent.MAX_OBJECTIVE, message = "L’objectif dépasse 600 caractères.") String objective,
        @Size(max = LessonContent.MAX_BODY, message = "La leçon est trop longue : coupe-la en deux.") String body) {

    public LessonPageDraft toDraft() {
        return new LessonPageDraft(videoUrl, objective, body);
    }
}
