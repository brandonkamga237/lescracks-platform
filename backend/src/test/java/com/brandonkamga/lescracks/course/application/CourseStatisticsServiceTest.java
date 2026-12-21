package com.brandonkamga.lescracks.course.application;

import com.brandonkamga.lescracks.course.domain.model.Lesson;
import com.brandonkamga.lescracks.course.domain.model.LessonFigures;
import com.brandonkamga.lescracks.course.domain.model.LessonKind;
import com.brandonkamga.lescracks.course.domain.model.LessonQuestion;
import com.brandonkamga.lescracks.course.domain.model.QuestionFigures;
import com.brandonkamga.lescracks.course.domain.port.QuestionStatistics;
import com.brandonkamga.lescracks.engagement.application.EngagementCounts;
import com.brandonkamga.lescracks.shared.exception.NotFoundException;
import com.brandonkamga.lescracks.support.InMemoryTaxonomy;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import java.time.Clock;
import java.time.Instant;
import java.time.ZoneOffset;
import java.util.ArrayList;
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.Mockito.mock;

class CourseStatisticsServiceTest {

    private static final Instant NOW = Instant.parse("2026-12-21T10:00:00Z");
    private static final Clock CLOCK = Clock.fixed(NOW, ZoneOffset.UTC);
    private static final String PAGE = """
            :::question a
            Première ?

            ( ) Faux
            ( ) Piège
            (x) Vrai
            > Parce que.
            :::

            :::question b
            Seconde ?

            (x) Vrai
            ( ) Faux
            > Parce que.
            :::""";

    private final InMemoryCourses.Courses courses = new InMemoryCourses.Courses();
    private final InMemoryCourses.Lessons lessons = new InMemoryCourses.Lessons();
    private final InMemoryCourses.Questions questions = new InMemoryCourses.Questions();
    private final InMemoryTaxonomy taxonomy = new InMemoryTaxonomy();
    private final List<LessonFigures> lessonFigures = new ArrayList<>();
    private final List<QuestionFigures> questionFigures = new ArrayList<>();
    private final QuestionStatistics statistics = new QuestionStatistics() {
        @Override public List<LessonFigures> lessons(Long courseId) { return lessonFigures; }
        @Override public List<QuestionFigures> questions(Long courseId) { return questionFigures; }
    };
    private final CourseStatisticsService service = new CourseStatisticsServiceImpl(courses, lessons, questions, statistics);
    private Long course;
    private Lesson stash;
    private Lesson intro;
    private LessonQuestion first;
    private LessonQuestion second;

    @BeforeEach
    void setUp() {
        CourseAuthoringService authoring = new CourseAuthoringServiceImpl(courses, lessons, taxonomy.service, mock(EngagementCounts.class), CLOCK);
        course = authoring.create("Git").course().getId();
        stash = authoring.addLesson(course, "Stash", LessonKind.READING);
        intro = authoring.addLesson(course, "Intro", LessonKind.VIDEO);
        new LessonPageServiceImpl(lessons, questions, CLOCK).savePage(course, stash.id(), new LessonPageDraft(null, "", PAGE));
        first = questions.list(stash.id()).get(0);
        second = questions.list(stash.id()).get(1);
    }

    @Test
    @DisplayName("every lesson has a line, with zeros when nobody opened it")
    void lessonLines() {
        lessonFigures.add(new LessonFigures(stash.id(), 10, 6));

        CourseStatistics read = service.requireStatistics(course);

        assertThat(read.lessons()).extracting(line -> line.lesson().id()).containsExactly(stash.id(), intro.id());
        assertThat(read.lessons().get(0).figures().dropped()).isEqualTo(4);
        assertThat(read.lessons().get(1).figures()).isEqualTo(new LessonFigures(intro.id(), 0, 0));
    }

    @Test
    @DisplayName("ambiguous questions come first, then the most reported, then the lowest success; the wrong option is named by its text")
    void weakestFirst() {
        questionFigures.add(new QuestionFigures(second.id(), 10, 9, 1, 1, 0));
        questionFigures.add(new QuestionFigures(first.id(), 10, 2, 1, 6, 1));

        List<CourseStatistics.QuestionLine> lines = service.requireStatistics(course).questions();

        assertThat(lines).extracting(line -> line.question().id()).containsExactly(first.id(), second.id());
        assertThat(lines.get(0).wrongOption()).isEqualTo("Piège");
        assertThat(lines.get(0).lesson().id()).isEqualTo(stash.id());
    }

    @Test
    @DisplayName("an unknown course is not found")
    void unknownCourse() {
        assertThatThrownBy(() -> service.requireStatistics(999L)).isInstanceOf(NotFoundException.class);
    }
}
