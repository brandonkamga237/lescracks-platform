package com.brandonkamga.lescracks.exam.api.dto;

import com.brandonkamga.lescracks.exam.application.RegistrationView;
import com.brandonkamga.lescracks.exam.domain.model.RegistrationStatus;

import java.time.Instant;

public record RegistrationResponse(String examSlug, String examTitle, RegistrationStatus status, Instant createdAt, Instant opensAt) {

    public static RegistrationResponse of(RegistrationView view) {
        return new RegistrationResponse(view.examSlug(), view.examTitle(), view.status(), view.createdAt(), view.opensAt());
    }
}
