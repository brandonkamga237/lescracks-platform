package com.brandonkamga.lescracks.course.api.dto;

import com.brandonkamga.lescracks.course.application.CourseReception;

public record CourseFiguresResponse(Long courseId, int readers, RatingResponse rating) {

    public static CourseFiguresResponse of(CourseReception.Line line) {
        return new CourseFiguresResponse(line.courseId(), line.readers(), RatingResponse.of(line.rating()));
    }
}
