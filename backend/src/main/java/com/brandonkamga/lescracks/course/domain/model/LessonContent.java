package com.brandonkamga.lescracks.course.domain.model;

import com.brandonkamga.lescracks.shared.exception.BadRequestException;

/**
 * The page of a lesson besides its title. The body is Markdown in which every question
 * is only a `::question[key]` line: the questions are stored apart.
 */
public record LessonContent(Long lessonId, String objective, String body) {

    public static final int MAX_BODY = 100_000;
    public static final int MAX_OBJECTIVE = 600;

    public static LessonContent of(Long lessonId, String objective, String body) {
        String goal = objective == null ? "" : objective.strip();
        if (goal.length() > MAX_OBJECTIVE) throw new BadRequestException("L’objectif dépasse " + MAX_OBJECTIVE + " caractères.");
        String text = body == null ? "" : body.strip();
        if (text.length() > MAX_BODY) throw new BadRequestException("La leçon est trop longue : coupe-la en deux.");
        return new LessonContent(lessonId, goal, text);
    }

    public LessonContent withBody(String body) {
        return new LessonContent(lessonId, objective, body);
    }
}
