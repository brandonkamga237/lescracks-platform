package com.brandonkamga.lescracks.course.api.dto;

import com.brandonkamga.lescracks.course.domain.model.Lesson;
import com.brandonkamga.lescracks.course.domain.model.LessonKind;

public record LessonResponse(Long id, String slug, int position, LessonKind kind, String title) {

    public static LessonResponse of(Lesson lesson) {
        return new LessonResponse(lesson.id(), lesson.slug(), lesson.position(), lesson.kind(), lesson.title());
    }
}
