package com.brandonkamga.lescracks.exam.domain.model;

/** Who gives the points of a block. */
public enum Grading {
    /** Nothing to grade. */
    NONE,
    /** The platform decides: the candidate only picked or ordered things. */
    AUTOMATIC,
    /** The platform proposes a mark and a grader confirms it: the candidate typed the answer. */
    SUGGESTED,
    /** A grader reads it. */
    MANUAL
}
