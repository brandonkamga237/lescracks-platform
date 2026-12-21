package com.brandonkamga.lescracks.course.api.dto;

import com.brandonkamga.lescracks.course.domain.model.LessonKind;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public record LessonRequest(
        @NotBlank(message = "Donne un titre à la leçon.") @Size(max = 160, message = "Le titre dépasse 160 caractères.") String title,
        @NotNull(message = "Choisis le type de la leçon.") LessonKind kind) {
}
