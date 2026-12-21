package com.brandonkamga.lescracks.course.domain.model;

/** A member answered the last lesson of a published course: every lesson of it is done. */
public record CourseCompleted(Long accountId, Long courseId, String courseTitle) {
}
