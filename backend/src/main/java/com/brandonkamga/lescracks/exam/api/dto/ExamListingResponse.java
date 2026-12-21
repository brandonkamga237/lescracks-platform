package com.brandonkamga.lescracks.exam.api.dto;

import com.brandonkamga.lescracks.exam.application.ExamListing;
import com.brandonkamga.lescracks.shared.dto.PageResponse;

import java.util.List;

public record ExamListingResponse(PageResponse<ExamCardResponse> exams, List<FacetResponse> themes, List<FacetResponse> tags) {

    public record FacetResponse(Long id, String name, String slug, long exams) {
        static FacetResponse of(ExamListing.Facet facet) {
            return new FacetResponse(facet.id(), facet.name(), facet.slug(), facet.exams());
        }
    }

    public static ExamListingResponse of(ExamListing listing) {
        return new ExamListingResponse(PageResponse.of(listing.exams(), ExamCardResponse::of),
                listing.themes().stream().map(FacetResponse::of).toList(), listing.tags().stream().map(FacetResponse::of).toList());
    }
}
