package com.brandonkamga.lescracks.course.domain.model;

import java.time.Instant;

/** A lesson of a published course, with what its address needs. */
public record PublishedLesson(Long id, String title, String slug, String courseSlug, Instant updatedAt, Long courseId) {

    public String path() {
        return "/cours/" + courseSlug + "/" + slug;
    }
}
