package com.brandonkamga.lescracks.exam.application;

import com.brandonkamga.lescracks.shared.paging.Paged;

import java.util.List;

/** One page of the list of exams, with the themes and tags a reader can narrow it by. */
public record ExamListing(Paged<ExamCard> exams, List<Facet> themes, List<Facet> tags) {

    public record Facet(Long id, String name, String slug, long exams) {
    }
}
