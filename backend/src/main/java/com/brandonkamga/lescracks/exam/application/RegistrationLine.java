package com.brandonkamga.lescracks.exam.application;

import com.brandonkamga.lescracks.exam.domain.model.ExamRegistration;

/** A signup as the team reads it: who asked, where it stands, and the variant kept for them. */
public record RegistrationLine(ExamRegistration registration, String name, String email, String variantLabel) {
}
