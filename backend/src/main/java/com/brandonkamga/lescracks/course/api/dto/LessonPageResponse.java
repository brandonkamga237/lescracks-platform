package com.brandonkamga.lescracks.course.api.dto;

import com.brandonkamga.lescracks.course.application.LessonPage;

public record LessonPageResponse(LessonResponse lesson, String objective, String body) {

    public static LessonPageResponse of(LessonPage page) {
        return new LessonPageResponse(LessonResponse.of(page.lesson()), page.content().objective(), page.content().body());
    }
}
