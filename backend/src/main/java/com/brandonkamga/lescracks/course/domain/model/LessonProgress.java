package com.brandonkamga.lescracks.course.domain.model;

/**
 * Where a member stands in one lesson. A lesson with questions is done when each was answered right
 * at least once; one without is done when the member says so.
 */
public record LessonProgress(Long lessonId, Long courseId, int asked, int solved, boolean completed) {

    public boolean done() {
        return asked > 0 ? solved >= asked : completed;
    }

    public boolean started() {
        return solved > 0 || completed;
    }
}
