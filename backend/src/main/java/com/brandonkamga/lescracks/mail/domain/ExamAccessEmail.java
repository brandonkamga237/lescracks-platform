package com.brandonkamga.lescracks.mail.domain;

/** Sent when the team opens a candidate's access: which exam, and where to prepare for it. */
public record ExamAccessEmail(String to, String firstName, String examTitle, String examSlug) implements Email {
}
