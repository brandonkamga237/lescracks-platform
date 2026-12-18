package com.brandonkamga.lescracks.exam.application;

import com.brandonkamga.lescracks.exam.domain.model.ExamVariant;
import com.brandonkamga.lescracks.exam.domain.port.ExamVariantStore;

import java.util.Comparator;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;

class InMemoryExamVariantStore implements ExamVariantStore {

    private final Map<Long, ExamVariant> variants = new LinkedHashMap<>();
    private long nextId = 1;
    /** Lets a test make the next save fail, the way a database would. */
    RuntimeException failure;

    @Override
    public List<ExamVariant> list(Long examId) {
        return variants.values().stream().filter(variant -> variant.examId().equals(examId))
                .sorted(Comparator.comparing(ExamVariant::label)).toList();
    }

    @Override
    public Optional<ExamVariant> find(Long examId, Long id) {
        return Optional.ofNullable(variants.get(id)).filter(variant -> variant.examId().equals(examId));
    }

    @Override
    public boolean labelTaken(Long examId, String label) {
        return list(examId).stream().anyMatch(variant -> variant.label().equals(label));
    }

    @Override
    public ExamVariant save(ExamVariant variant) {
        if (failure != null) throw failure;
        ExamVariant stored = new ExamVariant(nextId++, variant.examId(), variant.label(), variant.fileKey(), variant.fileName(),
                variant.fileSize(), variant.answers(), variant.createdAt());
        variants.put(stored.id(), stored);
        return stored;
    }

    @Override
    public void delete(Long id) {
        variants.remove(id);
    }
}
