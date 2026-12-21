package com.brandonkamga.lescracks.course.api.dto;

import com.brandonkamga.lescracks.course.application.LessonReading;
import com.brandonkamga.lescracks.course.domain.model.Lesson;
import com.brandonkamga.lescracks.course.domain.model.LessonKind;
import com.brandonkamga.lescracks.course.domain.model.QuestionForm;

import java.util.List;
import java.util.Set;

/** What a reader gets of a lesson. A question comes with its options' texts only: the right ones never leave the server before a try. */
public record LessonReadingResponse(Long id, String courseSlug, String courseTitle, Long categoryId, String slug, String title, LessonKind kind, String videoUrl, String objective,
                                    String body, List<QuestionResponse> questions, boolean done, LinkResponse previous, LinkResponse next) {

    public record QuestionResponse(Long id, String key, QuestionForm form, String stem, List<String> options, boolean solved) {
    }

    public record LinkResponse(String slug, String title) {

        static LinkResponse of(Lesson lesson) {
            return lesson == null ? null : new LinkResponse(lesson.slug(), lesson.title());
        }
    }

    public static LessonReadingResponse of(LessonReading reading) {
        Set<Long> solved = reading.solved();
        List<QuestionResponse> questions = reading.questions().stream().map(question -> new QuestionResponse(question.id(), question.key(), question.form(),
                question.stem(), question.options().stream().map(option -> option.text()).toList(), solved.contains(question.id()))).toList();
        return new LessonReadingResponse(reading.lesson().id(), reading.course().getSlug(), reading.course().getTitle(), reading.course().getCategoryId(), reading.lesson().slug(), reading.lesson().title(),
                reading.lesson().kind(), reading.content().videoUrl(), reading.content().objective(), reading.content().body(), questions, reading.done(),
                LinkResponse.of(reading.previous()), LinkResponse.of(reading.next()));
    }
}
