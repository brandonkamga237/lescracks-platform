package com.brandonkamga.lescracks.exam.api.dto;

import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

/** What the candidate declares when sending: whether an AI helped, and where and how. */
public record SubmitRequest(@NotNull Boolean aiUsed, @Size(max = 2000) String aiNote) {
}
