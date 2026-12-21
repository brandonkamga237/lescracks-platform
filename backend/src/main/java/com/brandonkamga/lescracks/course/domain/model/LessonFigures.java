package com.brandonkamga.lescracks.course.domain.model;

/** How many members opened a lesson's questions or finished it, and how many got to the end. */
public record LessonFigures(Long lessonId, int started, int finished) {

    public int dropped() {
        return Math.max(started - finished, 0);
    }
}
