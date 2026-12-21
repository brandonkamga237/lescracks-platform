package com.brandonkamga.lescracks.course.application;

/** How the team writes what a lesson says and asks. */
public interface LessonPageService {

    LessonPage requirePage(Long courseId, Long lessonId);

    /**
     * Keeps the page, and its questions apart from it. A question already known by its key is
     * updated in place, so what members did on it stays.
     */
    LessonPage savePage(Long courseId, Long lessonId, LessonPageDraft draft);

    /**
     * Adds pasted text to the end of the page; question lists (`? - + >`) become questions. A question
     * whose statement the lesson already holds is rewritten in place, so its key and what members did
     * on it stay.
     */
    LessonPage addToPage(Long courseId, Long lessonId, String text);
}
