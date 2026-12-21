package com.brandonkamga.lescracks.course.application;

import com.brandonkamga.lescracks.course.domain.model.Course;
import com.brandonkamga.lescracks.course.domain.model.Lesson;

import java.util.List;

/** A course with its lessons in reading order. */
public record CourseDetail(Course course, List<Lesson> lessons) {
}
