package com.brandonkamga.lescracks.course.application;

import com.brandonkamga.lescracks.course.domain.model.Lesson;
import com.brandonkamga.lescracks.course.domain.model.LessonFigures;
import com.brandonkamga.lescracks.course.domain.model.LessonQuestion;
import com.brandonkamga.lescracks.course.domain.model.QuestionFigures;
import com.brandonkamga.lescracks.course.domain.model.QuestionOption;
import com.brandonkamga.lescracks.course.domain.port.CourseStore;
import com.brandonkamga.lescracks.course.domain.port.LessonStore;
import com.brandonkamga.lescracks.course.domain.port.QuestionStatistics;
import com.brandonkamga.lescracks.course.domain.port.QuestionStore;
import com.brandonkamga.lescracks.shared.exception.NotFoundException;

import java.util.Comparator;
import java.util.List;
import java.util.Map;
import java.util.function.Function;
import java.util.stream.Collectors;

public class CourseStatisticsServiceImpl implements CourseStatisticsService {

    private final CourseStore courses;
    private final LessonStore lessons;
    private final QuestionStore questions;
    private final QuestionStatistics statistics;

    public CourseStatisticsServiceImpl(CourseStore courses, LessonStore lessons, QuestionStore questions, QuestionStatistics statistics) {
        this.courses = courses;
        this.lessons = lessons;
        this.questions = questions;
        this.statistics = statistics;
    }

    @Override
    public CourseStatistics requireStatistics(Long courseId) {
        courses.findById(courseId).orElseThrow(() -> new NotFoundException("Cours", "id", courseId));
        List<Lesson> held = lessons.list(courseId);
        Map<Long, Lesson> byId = held.stream().collect(Collectors.toMap(Lesson::id, Function.identity()));
        Map<Long, LessonFigures> lessonFigures = statistics.lessons(courseId).stream().collect(Collectors.toMap(LessonFigures::lessonId, Function.identity()));
        Map<Long, LessonQuestion> texts = questions.listByLessons(byId.keySet()).values().stream().flatMap(List::stream)
                .collect(Collectors.toMap(LessonQuestion::id, Function.identity()));

        List<CourseStatistics.LessonLine> lines = held.stream()
                .map(lesson -> new CourseStatistics.LessonLine(lesson, lessonFigures.getOrDefault(lesson.id(), new LessonFigures(lesson.id(), 0, 0)))).toList();
        List<CourseStatistics.QuestionLine> weakest = statistics.questions(courseId).stream()
                .filter(figures -> texts.containsKey(figures.questionId()))
                .map(figures -> line(figures, texts.get(figures.questionId()), byId.get(texts.get(figures.questionId()).lessonId())))
                .sorted(Comparator.comparing((CourseStatistics.QuestionLine line) -> !line.figures().ambiguous())
                        .thenComparing(line -> -line.figures().reports())
                        .thenComparing(line -> line.figures().successPercent() == null ? Integer.MAX_VALUE : line.figures().successPercent()))
                .toList();
        return new CourseStatistics(lines, weakest);
    }

    private static CourseStatistics.QuestionLine line(QuestionFigures figures, LessonQuestion question, Lesson lesson) {
        Integer option = figures.topWrongOption();
        List<QuestionOption> options = question.options();
        String wrong = option != null && option >= 0 && option < options.size() ? options.get(option).text() : null;
        return new CourseStatistics.QuestionLine(lesson, question, figures, wrong);
    }
}
