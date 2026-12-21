package com.brandonkamga.lescracks.course.api.dto;

import com.brandonkamga.lescracks.course.application.CourseListing;
import com.brandonkamga.lescracks.shared.dto.PageResponse;

import java.util.List;

public record CourseListingResponse(PageResponse<CourseCardResponse> courses, List<FacetResponse> themes, List<FacetResponse> tags) {

    public record FacetResponse(Long id, String name, String slug, long courses) {

        static FacetResponse of(CourseListing.Facet facet) {
            return new FacetResponse(facet.id(), facet.name(), facet.slug(), facet.courses());
        }
    }

    public static CourseListingResponse of(CourseListing listing) {
        return new CourseListingResponse(PageResponse.of(listing.courses(), CourseCardResponse::of),
                listing.themes().stream().map(FacetResponse::of).toList(), listing.tags().stream().map(FacetResponse::of).toList());
    }
}
