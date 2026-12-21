package com.brandonkamga.lescracks.exam.api.dto;

import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.util.List;

/** The theme and the tags an exam is filed under; both may be empty. */
public record ExamClassificationRequest(Long categoryId,
                                        @NotNull @Size(max = 20, message = "Un examen compte 20 étiquettes au plus.") List<@NotNull Long> tagIds) {
}
