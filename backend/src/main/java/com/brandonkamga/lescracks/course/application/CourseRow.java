package com.brandonkamga.lescracks.course.application;

import com.brandonkamga.lescracks.course.domain.model.Course;

/** A line of the back office list: what is needed to find a course, not the course itself. */
public record CourseRow(Course course, String theme, int lessons) {
}
