package com.brandonkamga.lescracks.course.application;

import com.brandonkamga.lescracks.course.domain.model.Lesson;
import com.brandonkamga.lescracks.course.domain.model.LessonContent;
import com.brandonkamga.lescracks.course.domain.model.LessonQuestion;
import com.brandonkamga.lescracks.course.domain.model.QuestionBlocks;
import com.brandonkamga.lescracks.course.domain.port.LessonStore;
import com.brandonkamga.lescracks.course.domain.port.QuestionStore;
import com.brandonkamga.lescracks.shared.exception.NotFoundException;

import java.time.Clock;
import java.time.Instant;
import java.util.List;

public class LessonPageServiceImpl implements LessonPageService {

    private final LessonStore lessons;
    private final QuestionStore questions;
    private final Clock clock;

    public LessonPageServiceImpl(LessonStore lessons, QuestionStore questions, Clock clock) {
        this.lessons = lessons;
        this.questions = questions;
        this.clock = clock;
    }

    @Override
    public LessonPage requirePage(Long courseId, Long lessonId) {
        Lesson lesson = requireLesson(courseId, lessonId);
        LessonContent content = lessons.findContent(lessonId).orElseThrow(() -> new NotFoundException("Leçon", "id", lessonId));
        return new LessonPage(lesson, content.withBody(QuestionBlocks.join(content.body(), questions.list(lessonId))));
    }

    @Override
    public LessonPage savePage(Long courseId, Long lessonId, LessonPageDraft draft) {
        Lesson lesson = requireLesson(courseId, lessonId);
        LessonContent checked = LessonContent.of(lessonId, draft.videoUrl(), draft.objective(), draft.body());
        QuestionBlocks.Split split = QuestionBlocks.split(checked.body());
        Instant now = clock.instant();
        List<LessonQuestion> written = split.questions();
        lessons.saveContent(checked.withBody(split.body()), now);
        questions.replace(lessonId, written, now);
        return requirePage(courseId, lesson.id());
    }

    private Lesson requireLesson(Long courseId, Long lessonId) {
        return lessons.find(courseId, lessonId).orElseThrow(() -> new NotFoundException("Leçon", "id", lessonId));
    }
}
