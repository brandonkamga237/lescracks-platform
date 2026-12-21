package com.brandonkamga.lescracks.course.api.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record CourseMarkdownRequest(
        @NotBlank(message = "Choisis un fichier à importer.")
        @Size(max = 1_000_000, message = "Le fichier est trop gros : importe le cours en plusieurs fois.") String markdown) {
}
