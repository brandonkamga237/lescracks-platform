package com.brandonkamga.lescracks.course.domain.model;

import com.brandonkamga.lescracks.shared.exception.BadRequestException;

import java.time.Instant;

/** One lesson of a course. Its content is written in the editor and arrives with the next lot. */
public record Lesson(Long id, Long courseId, String slug, int position, LessonKind kind, String title, Instant createdAt, Instant updatedAt) {

    public static final int MAX_TITLE = 160;
    /** A course is read in one sitting of lessons; a bigger subject is several courses, each pointing to the next. */
    public static final int MAX_PER_COURSE = 30;

    public static Lesson create(Long courseId, String slug, String title, LessonKind kind, int position, Instant now) {
        return new Lesson(null, courseId, slug, position, requireKind(kind), requireTitle(title), now, now);
    }

    public Lesson edited(String title, LessonKind kind, Instant now) {
        return new Lesson(id, courseId, slug, position, requireKind(kind), requireTitle(title), createdAt, now);
    }

    public Lesson at(int position) {
        return new Lesson(id, courseId, slug, position, kind, title, createdAt, updatedAt);
    }

    public static String requireTitle(String title) {
        String cleaned = title == null ? "" : title.strip();
        if (cleaned.isEmpty()) throw new BadRequestException("Donne un titre à la leçon.");
        if (cleaned.length() > MAX_TITLE) throw new BadRequestException("Le titre dépasse " + MAX_TITLE + " caractères.");
        return cleaned;
    }

    private static LessonKind requireKind(LessonKind kind) {
        if (kind == null) throw new BadRequestException("Choisis le type de la leçon.");
        return kind;
    }
}
