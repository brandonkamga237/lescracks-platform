package com.brandonkamga.lescracks.exam.domain.port;

import com.brandonkamga.lescracks.exam.domain.model.ExamResult;

import java.util.Collection;
import java.util.Map;
import java.util.Optional;

public interface ExamResultStore {

    Optional<ExamResult> find(Long attemptId);

    /** The published results of several attempts, in one query. */
    Map<Long, ExamResult> findAll(Collection<Long> attemptIds);

    /** Inserts the result, or keeps the review request of one already published. */
    ExamResult save(ExamResult result);

    /** Overwrites the figures of published results worked out again, in one statement. */
    void replaceAll(Collection<ExamResult> results);
}
