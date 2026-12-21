package com.brandonkamga.lescracks.exam.api.dto;

import com.brandonkamga.lescracks.exam.application.AttemptLine;
import com.brandonkamga.lescracks.exam.domain.model.AttemptStatus;

import java.time.Instant;

/** An attempt as the team lists it. */
public record AttemptLineResponse(Long id, int number, String name, String email, AttemptStatus status, Instant startedAt, Instant submittedAt,
                                  Boolean submittedOnTime, int graded, int toGrade, ExamResultBody result) {

    public static AttemptLineResponse of(AttemptLine line) {
        var attempt = line.attempt();
        return new AttemptLineResponse(attempt.getId(), attempt.getNumber(), line.name(), line.email(), attempt.getStatus(), attempt.getStartedAt(),
                attempt.getSubmittedAt(), attempt.getSubmittedOnTime(), line.graded(), line.toGrade(), ExamResultBody.of(line.result()));
    }
}
