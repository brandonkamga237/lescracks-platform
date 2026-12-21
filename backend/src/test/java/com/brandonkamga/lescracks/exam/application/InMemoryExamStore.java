package com.brandonkamga.lescracks.exam.application;

import com.brandonkamga.lescracks.exam.domain.model.Exam;
import com.brandonkamga.lescracks.exam.domain.model.ExamSummary;
import com.brandonkamga.lescracks.exam.domain.model.ExamVersion;
import com.brandonkamga.lescracks.exam.domain.model.VersionStatus;
import com.brandonkamga.lescracks.exam.domain.port.ExamStore;

import java.util.ArrayList;
import java.util.Comparator;
import java.util.HashSet;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;

/** Copies in and out like a database, so a forgotten save fails the test. */
class InMemoryExamStore implements ExamStore {

    private final Map<Long, Exam> exams = new LinkedHashMap<>();
    private final Map<Long, ExamVersion> versions = new LinkedHashMap<>();
    private long nextId = 1;

    @Override
    public List<ExamSummary> list() {
        return exams.values().stream()
                .map(exam -> new ExamSummary(exam.getId(), exam.getSlug(), exam.getTitle(),
                        findLatestPublished(exam.getId()).map(ExamVersion::getNumber).orElse(null),
                        findDraft(exam.getId()).isPresent(), exam.getUpdatedAt()))
                .toList();
    }

    @Override
    public Optional<Exam> findById(Long id) {
        return Optional.ofNullable(exams.get(id)).map(InMemoryExamStore::copy);
    }

    @Override
    public boolean slugTaken(String slug) {
        return exams.values().stream().anyMatch(exam -> exam.getSlug().equals(slug));
    }

    @Override
    public Exam save(Exam exam) {
        Exam stored = exam.toBuilder().id(exam.getId() == null ? nextId++ : exam.getId()).tagIds(new HashSet<>(exam.getTagIds())).build();
        exams.put(stored.getId(), stored);
        return copy(stored);
    }

    @Override
    public void delete(Long id) {
        exams.remove(id);
        versions.values().removeIf(version -> version.getExamId().equals(id));
    }

    @Override
    public Optional<ExamVersion> findDraft(Long examId) {
        return of(examId, VersionStatus.DRAFT).stream().findFirst();
    }

    @Override
    public Optional<ExamVersion> findLatestPublished(Long examId) {
        return of(examId, VersionStatus.PUBLISHED).stream().max(Comparator.comparingInt(ExamVersion::getNumber));
    }

    @Override
    public ExamVersion saveVersion(ExamVersion version) {
        ExamVersion stored = version.toBuilder().id(version.getId() == null ? nextId++ : version.getId()).build();
        versions.put(stored.getId(), stored);
        return stored.toBuilder().build();
    }

    private static Exam copy(Exam exam) {
        return exam.toBuilder().tagIds(new HashSet<>(exam.getTagIds())).build();
    }

    private List<ExamVersion> of(Long examId, VersionStatus status) {
        List<ExamVersion> found = new ArrayList<>();
        versions.values().stream()
                .filter(version -> version.getExamId().equals(examId) && version.getStatus() == status)
                .forEach(version -> found.add(version.toBuilder().build()));
        return found;
    }
}
