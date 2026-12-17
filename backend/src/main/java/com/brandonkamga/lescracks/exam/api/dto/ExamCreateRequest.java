package com.brandonkamga.lescracks.exam.api.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record ExamCreateRequest(
        @NotBlank(message = "Donne un titre à l’examen.") @Size(max = 200, message = "Le titre dépasse 200 caractères.") String title) {
}
