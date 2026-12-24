package com.brandonkamga.lescracks.surprise.api.dto;

import jakarta.validation.constraints.NotEmpty;

import java.util.List;

public record ItemOrderRequest(@NotEmpty(message = "L'ordre est vide.") List<Long> ids) {
}
