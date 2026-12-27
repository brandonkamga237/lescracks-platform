package com.brandonkamga.lescracks.course.application;

import com.brandonkamga.lescracks.course.domain.model.Course;
import com.brandonkamga.lescracks.course.domain.model.Lesson;
import com.brandonkamga.lescracks.course.domain.model.LessonSize;
import com.brandonkamga.lescracks.course.domain.model.RatingFigures;

import java.util.List;

/** A published course as a reader opens it. resume is the lesson to go back to, null when there is none to resume. */
public record CourseOverview(Course course, String theme, List<String> tags, List<Line> lessons, Next next, String resume, RatingFigures rating) {

    public record Line(Lesson lesson, boolean done, LessonSize size) {
    }

    public record Next(String slug, String title) {
    }
}
