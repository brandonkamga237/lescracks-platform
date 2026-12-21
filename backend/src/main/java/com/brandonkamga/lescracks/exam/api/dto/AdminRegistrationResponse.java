package com.brandonkamga.lescracks.exam.api.dto;

import com.brandonkamga.lescracks.exam.application.RegistrationLine;
import com.brandonkamga.lescracks.exam.domain.model.RegistrationStatus;

import java.time.Instant;

/** A signup as the team reads it. */
public record AdminRegistrationResponse(Long id, String name, String email, RegistrationStatus status, String variant, Instant createdAt, Instant decidedAt) {

    public static AdminRegistrationResponse of(RegistrationLine line) {
        var registration = line.registration();
        return new AdminRegistrationResponse(registration.getId(), line.name(), line.email(), registration.getStatus(), line.variantLabel(),
                registration.getCreatedAt(), registration.getDecidedAt());
    }
}
