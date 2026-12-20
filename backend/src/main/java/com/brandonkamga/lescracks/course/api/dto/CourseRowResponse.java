package com.brandonkamga.lescracks.course.api.dto;

import com.brandonkamga.lescracks.course.application.CourseRow;
import com.brandonkamga.lescracks.course.domain.model.CourseStatus;

import java.time.Instant;

public record CourseRowResponse(Long id, String slug, String title, String theme, CourseStatus status, int lessons, Instant updatedAt) {

    public static CourseRowResponse of(CourseRow row) {
        return new CourseRowResponse(row.course().getId(), row.course().getSlug(), row.course().getTitle(), row.theme(),
                row.course().getStatus(), row.lessons(), row.course().getUpdatedAt());
    }
}
