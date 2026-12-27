package com.brandonkamga.lescracks.course.application;

import com.brandonkamga.lescracks.course.domain.model.Course;
import com.brandonkamga.lescracks.course.domain.model.RatingFigures;

import java.util.List;

/** A line of the catalogue. done is how many lessons the signed-in member finished, null for a visitor. */
public record CourseCard(Course course, String theme, List<String> tags, int lessons, Integer done, RatingFigures rating) {
}
