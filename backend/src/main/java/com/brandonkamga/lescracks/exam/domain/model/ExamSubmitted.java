package com.brandonkamga.lescracks.exam.domain.model;

/** A candidate sent an exam, or its time ran out with something saved: the sitting is over. */
public record ExamSubmitted(Long accountId, Long examId, String examTitle) {
}
