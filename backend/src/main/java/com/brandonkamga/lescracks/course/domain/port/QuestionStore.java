package com.brandonkamga.lescracks.course.domain.port;

import com.brandonkamga.lescracks.course.domain.model.LessonQuestion;

import java.time.Instant;
import java.util.List;

public interface QuestionStore {

    /** In the order they appear in the lesson. */
    List<LessonQuestion> list(Long lessonId);

    /**
     * Makes the lesson hold exactly these questions: one with a known key is updated and keeps its id,
     * a new key adds one, a key that is gone removes its question.
     */
    void replace(Long lessonId, List<LessonQuestion> questions, Instant now);
}
