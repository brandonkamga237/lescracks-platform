package com.brandonkamga.lescracks.course.domain.port;

import com.brandonkamga.lescracks.course.domain.model.LessonQuestion;

import java.time.Instant;
import java.util.Collection;
import java.util.List;
import java.util.Map;
import java.util.Optional;

public interface QuestionStore {

    /** A question a reader may answer: it belongs to a lesson of a published course. */
    Optional<LessonQuestion> findPublished(Long id);

    /** Several questions a reader may answer, in one query, by id; an unknown or unpublished one is absent. */
    Map<Long, LessonQuestion> findPublishedByIds(Collection<Long> ids);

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
