package com.brandonkamga.lescracks.course.domain.model;

/** What the team filters the ratings by; null means "any". */
public record FeedbackSearch(Long courseId, Integer stars, boolean commented) {
}
