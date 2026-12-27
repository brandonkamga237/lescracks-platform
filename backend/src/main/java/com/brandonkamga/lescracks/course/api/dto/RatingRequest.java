package com.brandonkamga.lescracks.course.api.dto;

import com.brandonkamga.lescracks.course.domain.model.CourseRating;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.Size;

public record RatingRequest(
        @Min(value = 1, message = "Choisis entre une et cinq étoiles.") @Max(value = CourseRating.MAX_STARS, message = "Choisis entre une et cinq étoiles.") int stars,
        @Size(max = CourseRating.MAX_COMMENT, message = "Ton avis tient en 1000 caractères au plus.") String comment) {
}
