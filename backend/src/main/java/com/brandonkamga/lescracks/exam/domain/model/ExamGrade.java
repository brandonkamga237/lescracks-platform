package com.brandonkamga.lescracks.exam.domain.model;

import java.time.Instant;

/** The points of one question of one attempt. */
public record ExamGrade(Long attemptId, String blockId, int points, GradeSource source, String comment, Instant gradedAt) {

    public ExamGrade {
        comment = comment == null ? "" : comment.strip();
    }

    public boolean pending() {
        return source == GradeSource.SUGGESTED;
    }
}
