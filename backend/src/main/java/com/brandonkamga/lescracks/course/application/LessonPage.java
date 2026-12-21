package com.brandonkamga.lescracks.course.application;

import com.brandonkamga.lescracks.course.domain.model.Lesson;
import com.brandonkamga.lescracks.course.domain.model.LessonContent;

/** A lesson with its page as the editor opens it: the body holds each question in full. */
public record LessonPage(Lesson lesson, LessonContent content) {
}
