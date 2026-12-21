package com.brandonkamga.lescracks.exam.domain.model;

/** What a reader filters the published exams by; null means "any". */
public record ExamSearch(Long categoryId, Long tagId) {
}
