package com.brandonkamga.lescracks.exam.application;

import com.brandonkamga.lescracks.exam.domain.model.ExamRegistration;
import com.brandonkamga.lescracks.exam.domain.port.ExamRegistrationStore;

import java.util.Comparator;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.Objects;
import java.util.Set;
import java.util.stream.Collectors;

/** Copies in and out like a database, so a forgotten save fails the test. */
class InMemoryExamRegistrationStore implements ExamRegistrationStore {

    private final Map<Long, ExamRegistration> rows = new LinkedHashMap<>();
    private long nextId = 1;

    @Override
    public Optional<ExamRegistration> find(Long examId, Long accountId) {
        return rows.values().stream().filter(row -> row.getExamId().equals(examId) && row.getAccountId().equals(accountId)).findFirst().map(row -> row.toBuilder().build());
    }

    @Override
    public Optional<ExamRegistration> findInExam(Long examId, Long registrationId) {
        return Optional.ofNullable(rows.get(registrationId)).filter(row -> row.getExamId().equals(examId)).map(row -> row.toBuilder().build());
    }

    @Override
    public List<ExamRegistration> listByExam(Long examId) {
        return rows.values().stream().filter(row -> row.getExamId().equals(examId))
                .sorted(Comparator.comparing(ExamRegistration::getCreatedAt).thenComparing(ExamRegistration::getId)).map(row -> row.toBuilder().build()).toList();
    }

    @Override
    public List<ExamRegistration> listByAccount(Long accountId) {
        return rows.values().stream().filter(row -> row.getAccountId().equals(accountId))
                .sorted(Comparator.comparing(ExamRegistration::getCreatedAt).thenComparing(ExamRegistration::getId).reversed()).map(row -> row.toBuilder().build()).toList();
    }

    @Override
    public Set<Long> reservedVariants(Long examId) {
        return rows.values().stream().filter(row -> row.getExamId().equals(examId)).map(ExamRegistration::getVariantId).filter(Objects::nonNull).collect(Collectors.toSet());
    }

    @Override
    public ExamRegistration save(ExamRegistration registration) {
        ExamRegistration stored = registration.toBuilder().id(registration.getId() == null ? nextId++ : registration.getId()).build();
        rows.put(stored.getId(), stored);
        return stored.toBuilder().build();
    }
}
