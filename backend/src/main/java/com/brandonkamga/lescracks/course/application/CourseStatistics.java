package com.brandonkamga.lescracks.course.application;

import com.brandonkamga.lescracks.course.domain.model.Lesson;
import com.brandonkamga.lescracks.course.domain.model.LessonFigures;
import com.brandonkamga.lescracks.course.domain.model.LessonQuestion;
import com.brandonkamga.lescracks.course.domain.model.QuestionFigures;

import java.util.List;

/** What the team reads about a course: where members stop, and which questions mislead them. */
public record CourseStatistics(List<LessonLine> lessons, List<QuestionLine> questions) {

    public record LessonLine(Lesson lesson, LessonFigures figures) {
    }

    /** {@code wrongOption} is the text of the wrong option most members ticked first, null when none was. */
    public record QuestionLine(Lesson lesson, LessonQuestion question, QuestionFigures figures, String wrongOption) {
    }
}
