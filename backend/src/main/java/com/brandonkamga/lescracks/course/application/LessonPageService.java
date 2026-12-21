package com.brandonkamga.lescracks.course.application;

/** How the team writes what a lesson says and asks. */
public interface LessonPageService {

    LessonPage requirePage(Long courseId, Long lessonId);

    /**
     * Keeps the page, and its questions apart from it. A question already known by its key is
     * updated in place, so what members did on it stays.
     */
    LessonPage savePage(Long courseId, Long lessonId, LessonPageDraft draft);
}
