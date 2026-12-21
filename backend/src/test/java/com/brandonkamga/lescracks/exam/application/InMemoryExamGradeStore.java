package com.brandonkamga.lescracks.exam.application;

import com.brandonkamga.lescracks.exam.domain.model.ExamGrade;
import com.brandonkamga.lescracks.exam.domain.port.ExamGradeStore;

import java.util.Collection;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

/** Keeps the grades by attempt and block, like the table's primary key. */
class InMemoryExamGradeStore implements ExamGradeStore {

    private final Map<Long, Map<String, ExamGrade>> rows = new HashMap<>();

    @Override
    public Map<String, ExamGrade> grades(Long attemptId) {
        return new HashMap<>(rows.getOrDefault(attemptId, Map.of()));
    }

    @Override
    public Map<Long, Long> countGraded(Collection<Long> attemptIds) {
        Map<Long, Long> counts = new HashMap<>();
        attemptIds.forEach(id -> {
            long total = rows.getOrDefault(id, Map.of()).values().stream().filter(grade -> !grade.pending()).count();
            if (total > 0) counts.put(id, total);
        });
        return counts;
    }

    @Override
    public void save(ExamGrade grade) {
        rows.computeIfAbsent(grade.attemptId(), id -> new HashMap<>()).put(grade.blockId(), grade);
    }

    @Override
    public void saveAll(List<ExamGrade> grades) {
        grades.forEach(this::save);
    }
}
