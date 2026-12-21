package com.brandonkamga.lescracks.course.api.dto;

import com.brandonkamga.lescracks.course.application.CourseDetail;
import com.brandonkamga.lescracks.course.domain.model.Course;
import com.brandonkamga.lescracks.course.domain.model.CourseStatus;

import java.time.Instant;
import java.util.List;

public record CourseResponse(Long id, String slug, String title, String summary, String prerequisites, String coverImage, Long categoryId,
                             List<Long> tagIds, Long nextCourseId, CourseStatus status, Instant publishedAt, Instant updatedAt,
                             List<LessonResponse> lessons) {

    public static CourseResponse of(CourseDetail detail) {
        Course course = detail.course();
        return new CourseResponse(course.getId(), course.getSlug(), course.getTitle(), course.getSummary(), course.getPrerequisites(),
                course.getCoverImage(), course.getCategoryId(), course.getTagIds().stream().sorted().toList(), course.getNextCourseId(),
                course.getStatus(), course.getPublishedAt(), course.getUpdatedAt(), detail.lessons().stream().map(LessonResponse::of).toList());
    }
}
