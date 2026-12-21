package com.brandonkamga.lescracks.exam.domain.model;

/** Where a signup stands: waiting for the team, open to sit, refused, given up by the member, or being sat. */
public enum RegistrationStatus {
    PENDING,
    OPEN,
    REFUSED,
    WITHDRAWN,
    SITTING
}
