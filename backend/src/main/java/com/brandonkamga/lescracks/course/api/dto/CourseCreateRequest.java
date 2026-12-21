package com.brandonkamga.lescracks.course.api.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record CourseCreateRequest(
        @NotBlank(message = "Donne un titre au cours.") @Size(max = 160, message = "Le titre dépasse 160 caractères.") String title) {
}
