package com.brandonkamga.lescracks.exam.application;

import com.brandonkamga.lescracks.exam.domain.model.Exam;
import com.brandonkamga.lescracks.exam.domain.model.ExamSearch;
import com.brandonkamga.lescracks.exam.domain.model.ExamActivity;
import com.brandonkamga.lescracks.exam.domain.model.ExamSummary;
import com.brandonkamga.lescracks.exam.domain.model.ExamVersion;
import com.brandonkamga.lescracks.exam.domain.model.PublishedExam;
import com.brandonkamga.lescracks.exam.domain.model.VersionStatus;
import com.brandonkamga.lescracks.exam.domain.port.ExamStore;
import com.brandonkamga.lescracks.shared.paging.PageQuery;
import com.brandonkamga.lescracks.shared.paging.Paged;

import java.time.Instant;
import java.util.Set;
import java.util.ArrayList;
import java.util.Collection;
import java.util.Comparator;
import java.util.HashMap;
import java.util.HashSet;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;

/** Copies in and out like a database, so a forgotten save fails the test. */
class InMemoryExamStore implements ExamStore {

    private final Map<Long, Exam> exams = new LinkedHashMap<>();
    private final Map<Long, ExamVersion> versions = new LinkedHashMap<>();
    private final Map<Long, Set<String>> withdrawn = new HashMap<>();
    private long nextId = 1;

    @Override
    public List<ExamSummary> list() {
        return exams.values().stream()
                .map(exam -> new ExamSummary(exam.getId(), exam.getSlug(), exam.getTitle(),
                        findLatestPublished(exam.getId()).map(ExamVersion::getNumber).orElse(null),
                        findDraft(exam.getId()).isPresent(), exam.getUpdatedAt(), exam.isRetired(), ExamActivity.NONE))
                .toList();
    }

    @Override
    public Optional<Exam> findById(Long id) {
        return Optional.ofNullable(exams.get(id)).map(InMemoryExamStore::copy);
    }

    @Override
    public Map<Long, Exam> findAll(Collection<Long> ids) {
        Map<Long, Exam> found = new HashMap<>();
        ids.forEach(id -> findById(id).ifPresent(exam -> found.put(id, exam)));
        return found;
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
    public Optional<ExamVersion> findVersion(Long versionId) {
        return Optional.ofNullable(versions.get(versionId)).map(version -> version.toBuilder().build());
    }

    @Override
    public Set<String> withdrawnQuestions(Long versionId) {
        return new HashSet<>(withdrawn.getOrDefault(versionId, Set.of()));
    }

    @Override
    public void withdrawQuestion(Long versionId, String blockId, Instant at) {
        withdrawn.computeIfAbsent(versionId, id -> new HashSet<>()).add(blockId);
    }

    @Override
    public ExamVersion saveVersion(ExamVersion version) {
        ExamVersion stored = version.toBuilder().id(version.getId() == null ? nextId++ : version.getId()).build();
        versions.put(stored.getId(), stored);
        return stored.toBuilder().build();
    }

    @Override
    public Paged<PublishedExam> searchPublished(ExamSearch search, PageQuery page) {
        List<PublishedExam> all = new ArrayList<>(exams.values().stream()
                .filter(exam -> !exam.isRetired())
                .filter(exam -> search.categoryId() == null || search.categoryId().equals(exam.getCategoryId()))
                .filter(exam -> search.tagId() == null || exam.getTagIds().contains(search.tagId()))
                .map(exam -> findLatestPublished(exam.getId()).map(version -> new PublishedExam(copy(exam), version)))
                .flatMap(Optional::stream)
                .toList());
        java.util.Collections.reverse(all);
        int from = Math.min(page.page() * page.size(), all.size());
        return new Paged<>(all.subList(from, Math.min(from + page.size(), all.size())), page.page(), page.size(), all.size());
    }

    @Override
    public Optional<PublishedExam> findPublishedBySlug(String slug) {
        return exams.values().stream().filter(exam -> exam.getSlug().equals(slug))
                .map(exam -> findLatestPublished(exam.getId()).map(version -> new PublishedExam(copy(exam), version)))
                .flatMap(Optional::stream).findFirst();
    }

    @Override
    public Map<Long, Long> countPublishedByCategory() {
        Map<Long, Long> counts = new HashMap<>();
        exams.values().stream().filter(exam -> !exam.isRetired() && exam.getCategoryId() != null && findLatestPublished(exam.getId()).isPresent())
                .forEach(exam -> counts.merge(exam.getCategoryId(), 1L, Long::sum));
        return counts;
    }

    @Override
    public Map<Long, Long> countPublishedByTag() {
        Map<Long, Long> counts = new HashMap<>();
        exams.values().stream().filter(exam -> !exam.isRetired() && findLatestPublished(exam.getId()).isPresent())
                .forEach(exam -> exam.getTagIds().forEach(tag -> counts.merge(tag, 1L, Long::sum)));
        return counts;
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
