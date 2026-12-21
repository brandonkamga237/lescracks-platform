package com.brandonkamga.lescracks.course.domain.model;

/** A lesson of a published course, with what its address needs. */
public record PublishedLesson(Long id, String title, String slug, String courseSlug) {

    public String path() {
        return "/cours/" + courseSlug + "/" + slug;
    }
}
