package com.brandonkamga.lescracks.exam.api.dto;

import com.brandonkamga.lescracks.exam.domain.model.SignalKind;

import jakarta.validation.constraints.NotNull;

public record SignalRequest(@NotNull SignalKind kind) {
}
