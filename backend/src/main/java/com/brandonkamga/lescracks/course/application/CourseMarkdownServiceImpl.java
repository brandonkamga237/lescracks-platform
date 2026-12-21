package com.brandonkamga.lescracks.course.application;

import com.brandonkamga.lescracks.course.domain.model.CourseMarkdown;
import com.brandonkamga.lescracks.course.domain.model.CourseMarkdown.Section;
import com.brandonkamga.lescracks.course.domain.model.Lesson;
import com.brandonkamga.lescracks.course.domain.model.LessonContent;
import com.brandonkamga.lescracks.course.domain.model.LessonKind;
import com.brandonkamga.lescracks.course.domain.model.LessonQuestion;
import com.brandonkamga.lescracks.course.domain.model.QuestionBlocks;
import com.brandonkamga.lescracks.course.domain.model.QuestionList;
import com.brandonkamga.lescracks.course.domain.port.LessonStore;
import com.brandonkamga.lescracks.course.domain.port.QuestionStore;
import com.brandonkamga.lescracks.shared.exception.BadRequestException;

import java.time.Clock;
import java.time.Instant;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

public class CourseMarkdownServiceImpl implements CourseMarkdownService {

    private final CourseAuthoringService authoring;
    private final LessonStore lessons;
    private final QuestionStore questions;
    private final Clock clock;

    public CourseMarkdownServiceImpl(CourseAuthoringService authoring, LessonStore lessons, QuestionStore questions, Clock clock) {
        this.authoring = authoring;
        this.lessons = lessons;
        this.questions = questions;
        this.clock = clock;
    }

    @Override
    public String requireMarkdown(Long courseId) {
        CourseDetail detail = authoring.requireCourse(courseId);
        List<Long> ids = detail.lessons().stream().map(Lesson::id).toList();
        Map<Long, LessonContent> contents = lessons.findContents(ids);
        Map<Long, List<LessonQuestion>> asked = questions.listByLessons(ids);
        List<Section> sections = detail.lessons().stream().map(lesson -> new Section(lesson.title(),
                QuestionBlocks.join(contents.containsKey(lesson.id()) ? contents.get(lesson.id()).body() : "", asked.getOrDefault(lesson.id(), List.of())))).toList();
        return CourseMarkdown.write(detail.course().getTitle(), sections);
    }

    @Override
    public ImportResult importMarkdown(Long courseId, String markdown) {
        CourseDetail detail = authoring.requireCourse(courseId);
        List<Section> sections = CourseMarkdown.read(markdown);
        Map<String, Lesson> held = new HashMap<>();
        detail.lessons().forEach(lesson -> held.put(CourseMarkdown.sameLesson(lesson.title()), lesson));
        long added = sections.stream().filter(section -> !held.containsKey(CourseMarkdown.sameLesson(section.title()))).count();
        if (detail.lessons().size() + added > Lesson.MAX_PER_COURSE) {
            throw new BadRequestException("Un cours compte " + Lesson.MAX_PER_COURSE + " leçons au plus : le fichier en ajouterait " + added + " aux " + detail.lessons().size() + " déjà écrites.");
        }
        Map<Long, List<LessonQuestion>> asked = questions.listByLessons(detail.lessons().stream().map(Lesson::id).toList());
        Map<Long, LessonContent> contents = lessons.findContents(detail.lessons().stream().map(Lesson::id).toList());

        List<Planned> plan = new ArrayList<>();
        for (Section section : sections) {
            Lesson lesson = held.get(CourseMarkdown.sameLesson(section.title()));
            Map<String, String> keys = new HashMap<>();
            if (lesson != null) asked.getOrDefault(lesson.id(), List.of()).forEach(question -> keys.putIfAbsent(question.stem(), question.key()));
            try {
                QuestionBlocks.Split split = QuestionBlocks.split(QuestionList.toBlocks(section.body(), keys));
                LessonContent.of(null, null, "", split.body());
                plan.add(new Planned(section.title(), lesson, split));
            } catch (BadRequestException problem) {
                throw new BadRequestException("Leçon « " + section.title() + " » : " + problem.getMessage());
            }
        }

        Instant now = clock.instant();
        int created = 0;
        int count = 0;
        for (Planned step : plan) {
            Lesson lesson = step.lesson() != null ? step.lesson() : authoring.addLesson(courseId, step.title(), LessonKind.READING);
            if (step.lesson() == null) created++;
            LessonContent content = contents.getOrDefault(lesson.id(), new LessonContent(lesson.id(), null, "", ""));
            lessons.saveContent(LessonContent.of(lesson.id(), content.videoUrl(), content.objective(), step.split().body()), now);
            questions.replace(lesson.id(), step.split().questions(), now);
            count += step.split().questions().size();
        }
        return new ImportResult(created, plan.size() - created, count);
    }

    private record Planned(String title, Lesson lesson, QuestionBlocks.Split split) {
    }
}
