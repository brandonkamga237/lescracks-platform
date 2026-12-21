package com.brandonkamga.lescracks.course.api.dto;

import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.util.List;

public record LessonOrderRequest(@NotNull @Size(max = 30) List<@NotNull Long> ids) {
}
