package com.brandonkamga.lescracks.course.application;

public interface QuestionReportingService {

    /** A member tells the team a question is wrong or unclear; the reason is optional and a second report replaces the first. */
    void report(String email, Long questionId, String reason);
}
