package com.brandonkamga.lescracks.exam.domain.model;

/** Where a signup stands: waiting for the team, open to sit, refused, or given up by the member. */
public enum RegistrationStatus {
    PENDING,
    OPEN,
    REFUSED,
    WITHDRAWN
}
