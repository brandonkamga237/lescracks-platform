package com.brandonkamga.lescracks.exam.domain.model;

public enum GradeSource {
    /** The platform decided: the candidate only picked or ordered things. */
    AUTO,
    /** The platform proposes, a grader must still confirm it. */
    SUGGESTED,
    /** A grader gave it. */
    MANUAL
}
