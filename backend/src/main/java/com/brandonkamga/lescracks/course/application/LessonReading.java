package com.brandonkamga.lescracks.course.application;

import com.brandonkamga.lescracks.course.domain.model.Course;
import com.brandonkamga.lescracks.course.domain.model.Lesson;
import com.brandonkamga.lescracks.course.domain.model.LessonContent;
import com.brandonkamga.lescracks.course.domain.model.LessonQuestion;

import java.util.List;
import java.util.Set;

/**
 * A lesson as a reader opens it: the body holds only `::question[key]` references, and the questions
 * come with their right answers, which the reader's response must leave out.
 */
public record LessonReading(Course course, Lesson lesson, LessonContent content, List<LessonQuestion> questions, Set<Long> solved,
                            boolean done, Lesson previous, Lesson next) {
}
