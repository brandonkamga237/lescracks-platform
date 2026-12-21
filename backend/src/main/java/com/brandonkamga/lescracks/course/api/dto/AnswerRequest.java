package com.brandonkamga.lescracks.course.api.dto;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.Size;

import java.util.List;

public record AnswerRequest(
        @NotEmpty(message = "Choisis une réponse.") @Size(max = 6, message = "Une question propose six réponses au plus.") List<Integer> choices,
        @Min(value = 1, message = "Le numéro de l’essai commence à 1.") @Max(value = 100, message = "Le numéro de l’essai est trop grand.") int attempt) {
}
