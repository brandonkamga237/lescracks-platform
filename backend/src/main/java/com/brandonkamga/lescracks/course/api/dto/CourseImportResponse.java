package com.brandonkamga.lescracks.course.api.dto;

import com.brandonkamga.lescracks.course.application.CourseMarkdownService.ImportResult;

public record CourseImportResponse(int created, int updated, int questions) {

    public static CourseImportResponse of(ImportResult result) {
        return new CourseImportResponse(result.created(), result.updated(), result.questions());
    }
}
