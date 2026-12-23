package com.brandonkamga.lescracks.mail.domain;

/** Sent when the team cancels an attempt for a problem on its side: it does not count, and the candidate may start again. */
public record ExamAttemptCancelledEmail(String to, String firstName, String examTitle, String examSlug) implements Email {
}
