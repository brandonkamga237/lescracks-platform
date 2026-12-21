package com.brandonkamga.lescracks.course.application;

/** What the editor sends back: the body holds each question in full. */
public record LessonPageDraft(String videoUrl, String objective, String body) {
}
