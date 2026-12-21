package com.brandonkamga.lescracks.course.domain.port;

import com.brandonkamga.lescracks.course.domain.model.LessonProgress;
import com.brandonkamga.lescracks.course.domain.model.QuestionAttempt;

import java.time.Instant;
import java.util.Collection;
import java.util.List;
import java.util.Set;

public interface ProgressStore {

    /** One entry per lesson of the courses, in one query, whether or not the member touched it. */
    List<LessonProgress> lessonProgress(Long accountId, Collection<Long> courseIds);

    /** The ids of the lesson's questions the member answered right at least once. */
    Set<Long> solvedQuestions(Long accountId, Long lessonId);

    void recordAttempt(QuestionAttempt attempt);

    /** Idempotent: finishing twice keeps the first date. */
    void complete(Long accountId, Long lessonId, Instant now);
}
