package com.brandonkamga.lescracks.mail.domain;

import java.time.LocalDate;

/** Sent when the team publishes a result. After a failure it says on which day the next attempt opens. */
public record ExamResultEmail(String to, String firstName, String examTitle, String examSlug, boolean passed, LocalDate nextAttempt) implements Email {
}
