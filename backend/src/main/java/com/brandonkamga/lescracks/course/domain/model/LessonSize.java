package com.brandonkamga.lescracks.course.domain.model;

/** How much a lesson holds, enough to tell a reader what to expect without sending them the page. */
public record LessonSize(Long lessonId, int characters, int questions) {

    /** About 200 words a minute at six characters a word; a lesson is never promised shorter than a minute. */
    private static final int CHARACTERS_PER_MINUTE = 1200;

    public int readingMinutes() {
        return Math.max(1, (characters + CHARACTERS_PER_MINUTE - 1) / CHARACTERS_PER_MINUTE);
    }
}
