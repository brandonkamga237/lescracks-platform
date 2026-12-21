package com.brandonkamga.lescracks.course.domain.port;

import java.time.Instant;

public interface QuestionReports {

    /** Records that the member finds the question wrong or unclear; a second report of the same member replaces the first. */
    void report(Long accountId, Long questionId, String reason, Instant now);
}
