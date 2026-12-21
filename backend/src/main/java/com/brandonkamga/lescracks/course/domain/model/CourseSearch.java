package com.brandonkamga.lescracks.course.domain.model;

/** What a reader filters the published courses by; null means "any". */
public record CourseSearch(Long categoryId, Long tagId) {
}
