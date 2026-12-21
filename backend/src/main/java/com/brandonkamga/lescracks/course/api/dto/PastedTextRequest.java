package com.brandonkamga.lescracks.course.api.dto;

import com.brandonkamga.lescracks.course.domain.model.LessonContent;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record PastedTextRequest(
        @NotBlank(message = "Colle le texte à ajouter.")
        @Size(max = LessonContent.MAX_BODY, message = "Le texte collé est trop long : ajoute-le en plusieurs fois.") String text) {
}
