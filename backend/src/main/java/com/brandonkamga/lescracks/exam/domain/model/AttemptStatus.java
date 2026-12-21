package com.brandonkamga.lescracks.exam.domain.model;

public enum AttemptStatus {
    IN_PROGRESS,
    SUBMITTED,
    /** Our fault (an outage, a wrong subject): it does not count against the candidate. */
    CANCELLED
}
