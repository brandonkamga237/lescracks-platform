package com.brandonkamga.lescracks.course.domain.port;

import com.brandonkamga.lescracks.course.domain.model.LessonQuestion;

import java.time.Instant;
import java.util.Collection;
import java.util.List;
import java.util.Map;

public interface QuestionStore {

    /** In the order they appear in the lesson. */
    List<LessonQuestion> list(Long lessonId);

    /** The questions of several lessons in one query, each list in lesson order; a lesson without any is absent. */
    Map<Long, List<LessonQuestion>> listByLessons(Collection<Long> lessonIds);

    /**
     * Makes the lesson hold exactly these questions: one with a known key is updated and keeps its id,
     * a new key adds one, a key that is gone removes its question.
     */
    void replace(Long lessonId, List<LessonQuestion> questions, Instant now);
}
