package com.brandonkamga.lescracks.exam.application;

import com.brandonkamga.lescracks.exam.domain.model.RegistrationStatus;

import java.time.Instant;

/** A member's signup for one exam, as that member reads it. {@code opensAt} is set while a failed attempt makes the next one wait. */
public record RegistrationView(String examSlug, String examTitle, RegistrationStatus status, Instant createdAt, Instant opensAt) {
}
