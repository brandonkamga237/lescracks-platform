package com.brandonkamga.lescracks.course.domain.model;

/** A question to review, with where it was met so the reader knows what it is about. */
public record DueQuestion(LessonQuestion question, String courseSlug, String courseTitle, String lessonSlug, String lessonTitle, int box) {
}
