package com.brandonkamga.lescracks.course.domain.model;

/** A question that is due for review, and where the member met it, so they know what it is about. */
public record DueRef(Long questionId, String courseSlug, String courseTitle, String lessonSlug, String lessonTitle, int box) {
}
