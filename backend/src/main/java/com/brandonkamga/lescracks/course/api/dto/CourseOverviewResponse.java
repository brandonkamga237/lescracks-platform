package com.brandonkamga.lescracks.course.api.dto;

import com.brandonkamga.lescracks.course.application.CourseOverview;
import com.brandonkamga.lescracks.course.domain.model.LessonKind;

import java.time.Instant;
import java.util.List;

public record CourseOverviewResponse(String slug, String title, String summary, String prerequisites, String coverImage, Long categoryId, String theme,
                                     List<String> tags,
                                     Instant publishedAt, List<LineResponse> lessons, NextResponse next, String resume) {

    public record LineResponse(String slug, String title, LessonKind kind, boolean done) {
    }

    public record NextResponse(String slug, String title) {
    }

    public static CourseOverviewResponse of(CourseOverview overview) {
        var course = overview.course();
        return new CourseOverviewResponse(course.getSlug(), course.getTitle(), course.getSummary(), course.getPrerequisites(), course.getCoverImage(), course.getCategoryId(),
                overview.theme(), overview.tags(), course.getPublishedAt(),
                overview.lessons().stream().map(line -> new LineResponse(line.lesson().slug(), line.lesson().title(), line.lesson().kind(), line.done())).toList(),
                overview.next() == null ? null : new NextResponse(overview.next().slug(), overview.next().title()), overview.resume());
    }
}
