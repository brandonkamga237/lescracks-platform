package com.brandonkamga.lescracks.exam.application;

import com.brandonkamga.lescracks.exam.domain.model.ExamResult;
import com.brandonkamga.lescracks.exam.domain.port.ExamResultStore;

import java.util.Collection;
import java.util.HashMap;
import java.util.Map;
import java.util.Optional;

/** A published result is kept as it was; saving again only moves the review request, like the table. */
class InMemoryExamResultStore implements ExamResultStore {

    private final Map<Long, ExamResult> rows = new HashMap<>();

    @Override
    public Optional<ExamResult> find(Long attemptId) {
        return Optional.ofNullable(rows.get(attemptId));
    }

    @Override
    public Map<Long, ExamResult> findAll(Collection<Long> attemptIds) {
        Map<Long, ExamResult> found = new HashMap<>();
        attemptIds.forEach(id -> { if (rows.containsKey(id)) found.put(id, rows.get(id)); });
        return found;
    }

    @Override
    public ExamResult save(ExamResult result) {
        ExamResult before = rows.get(result.attemptId());
        ExamResult stored = before == null ? result : new ExamResult(before.attemptId(), before.points(), before.maxPoints(), before.percent(),
                before.passed(), before.distinction(), before.steps(), before.publishedAt(), result.reviewRequestedAt());
        rows.put(stored.attemptId(), stored);
        return stored;
    }

    @Override
    public void replaceAll(Collection<ExamResult> replaced) {
        replaced.forEach(result -> rows.replace(result.attemptId(), result));
    }
}
