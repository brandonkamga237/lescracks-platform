package com.brandonkamga.lescracks.course.application;

import com.brandonkamga.lescracks.shared.paging.Paged;

import java.util.List;

/** One page of the catalogue, with the themes and tags a reader can narrow it by. */
public record CourseListing(Paged<CourseCard> courses, List<Facet> themes, List<Facet> tags) {

    public record Facet(Long id, String name, String slug, long courses) {
    }
}
