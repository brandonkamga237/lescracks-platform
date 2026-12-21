package com.brandonkamga.lescracks.course.application;

import com.brandonkamga.lescracks.course.domain.model.Lesson;
import com.brandonkamga.lescracks.course.domain.model.LessonContent;
import com.brandonkamga.lescracks.course.domain.model.LessonQuestion;
import com.brandonkamga.lescracks.course.domain.model.QuestionBlocks;
import com.brandonkamga.lescracks.course.domain.model.QuestionList;
import com.brandonkamga.lescracks.course.domain.port.LessonStore;
import com.brandonkamga.lescracks.course.domain.port.QuestionStore;
import com.brandonkamga.lescracks.shared.exception.BadRequestException;
import com.brandonkamga.lescracks.shared.exception.NotFoundException;

import java.time.Clock;
import java.time.Instant;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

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

    @Override
    public LessonPage addToPage(Long courseId, Long lessonId, String text) {
        requireLesson(courseId, lessonId);
        LessonContent content = lessons.findContent(lessonId).orElseThrow(() -> new NotFoundException("Leçon", "id", lessonId));
        List<LessonQuestion> held = questions.list(lessonId);
        Map<String, String> keysByStatement = new HashMap<>();
        held.forEach(question -> keysByStatement.putIfAbsent(question.stem(), question.key()));
        QuestionBlocks.Split pasted = QuestionBlocks.split(QuestionList.toBlocks(text, keysByStatement));

        List<LessonQuestion> merged = new ArrayList<>(held);
        String added = pasted.body();
        for (LessonQuestion question : pasted.questions()) {
            int at = indexOf(merged, question.key());
            if (at >= 0) {
                merged.set(at, question.at(merged.get(at).position()));
                added = added.replaceAll("(?m)^::question\\[" + question.key() + "]\\s*$\\n?", "");
            } else {
                merged.add(question.at(merged.size()));
            }
        }
        if (merged.size() > QuestionBlocks.MAX_PER_LESSON) throw new BadRequestException("Une leçon compte " + QuestionBlocks.MAX_PER_LESSON + " questions au plus.");
        String body = (content.body() + "\n\n" + added.strip()).strip();
        LessonContent checked = LessonContent.of(lessonId, content.videoUrl(), content.objective(), body);
        Instant now = clock.instant();
        lessons.saveContent(checked, now);
        questions.replace(lessonId, merged, now);
        return requirePage(courseId, lessonId);
    }

    private static int indexOf(List<LessonQuestion> list, String key) {
        for (int at = 0; at < list.size(); at++) if (list.get(at).key().equals(key)) return at;
        return -1;
    }

    private Lesson requireLesson(Long courseId, Long lessonId) {
        return lessons.find(courseId, lessonId).orElseThrow(() -> new NotFoundException("Leçon", "id", lessonId));
    }
}
