package com.brandonkamga.lescracks.exam.domain.model;

/** An exam as a candidate sees it: the exam itself and the version they would sit. */
public record PublishedExam(Exam exam, ExamVersion version) {
}
