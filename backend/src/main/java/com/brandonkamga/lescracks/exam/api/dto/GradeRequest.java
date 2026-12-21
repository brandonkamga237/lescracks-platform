package com.brandonkamga.lescracks.exam.api.dto;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.Size;

public record GradeRequest(@Min(0) @Max(1000) int points, @Size(max = 2000) String comment) {
}
