package com.brandonkamga.lescracks.course.domain.model;

/** What a reader filters the published courses by; null means "any". A course nobody rated yet stands at five stars. */
public record CourseSearch(Long categoryId, Long tagId, Integer minStars) {
}
