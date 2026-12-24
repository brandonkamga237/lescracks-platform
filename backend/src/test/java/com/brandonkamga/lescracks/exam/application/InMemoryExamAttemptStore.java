package com.brandonkamga.lescracks.exam.application;

import com.brandonkamga.lescracks.exam.domain.model.AttemptStatus;
import com.brandonkamga.lescracks.exam.domain.model.ExamAttempt;
import com.brandonkamga.lescracks.exam.domain.model.SignalKind;
import com.brandonkamga.lescracks.exam.domain.port.ExamAttemptStore;

import java.time.Instant;
import java.util.ArrayList;
import java.util.Collection;
import java.util.Comparator;
import java.util.EnumMap;
import java.util.HashMap;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Optional;
import java.util.Set;
import java.util.regex.Matcher;
import java.util.regex.Pattern;
import java.util.stream.Collectors;

/** Copies in and out like a database, so a forgotten save fails the test. */
class InMemoryExamAttemptStore implements ExamAttemptStore {

    private final Map<Long, ExamAttempt> rows = new LinkedHashMap<>();
    private final Map<Long, Map<String, String>> answers = new HashMap<>();
    final List<Object[]> signals = new ArrayList<>();
    private static final Pattern DEPOSIT_KEY = Pattern.compile("\"key\":\"([^\"]+)\"");
    private long nextId = 1;

    @Override
    public Optional<ExamAttempt> find(Long id) {
        return Optional.ofNullable(rows.get(id)).map(row -> row.toBuilder().build());
    }

    @Override
    public Optional<ExamAttempt> findByRegistration(Long registrationId) {
        return rows.values().stream().filter(row -> row.getRegistrationId().equals(registrationId) && row.getStatus() != AttemptStatus.CANCELLED)
                .max(Comparator.comparingInt(ExamAttempt::getNumber)).map(row -> row.toBuilder().build());
    }

    @Override
    public ExamAttempt save(ExamAttempt attempt) {
        ExamAttempt stored = attempt.toBuilder().id(attempt.getId() == null ? nextId++ : attempt.getId()).build();
        rows.put(stored.getId(), stored);
        return stored.toBuilder().build();
    }

    @Override
    public List<ExamAttempt> listByExam(Long examId) {
        return rows.values().stream().filter(row -> row.getExamId().equals(examId))
                .sorted(Comparator.comparing(ExamAttempt::getStartedAt).thenComparing(ExamAttempt::getId)).map(row -> row.toBuilder().build()).toList();
    }

    @Override
    public Set<Long> usedVariants(Long examId, Long accountId) {
        return rows.values().stream().filter(row -> row.getExamId().equals(examId) && row.getAccountId().equals(accountId))
                .map(ExamAttempt::getVariantId).filter(Objects::nonNull).collect(Collectors.toSet());
    }

    @Override
    public Map<Long, Long> countParticipants(Collection<Long> examIds) {
        return rows.values().stream().filter(row -> examIds.contains(row.getExamId()) && row.getStatus() != AttemptStatus.CANCELLED)
                .collect(Collectors.groupingBy(ExamAttempt::getExamId, Collectors.mapping(ExamAttempt::getAccountId, Collectors.collectingAndThen(Collectors.toSet(), set -> (long) set.size()))));
    }

    @Override
    public int lastNumber(Long registrationId) {
        return rows.values().stream().filter(row -> row.getRegistrationId().equals(registrationId)).mapToInt(ExamAttempt::getNumber).max().orElse(0);
    }

    @Override
    public int countStanding(Long registrationId) {
        return (int) rows.values().stream().filter(row -> row.getRegistrationId().equals(registrationId) && row.getStatus() != AttemptStatus.CANCELLED).count();
    }

    @Override
    public void saveAnswer(Long attemptId, String blockId, String answer, Instant at) {
        answers.computeIfAbsent(attemptId, id -> new HashMap<>()).put(blockId, answer);
    }

    @Override
    public void deleteAnswer(Long attemptId, String blockId) {
        answers.getOrDefault(attemptId, new HashMap<>()).remove(blockId);
    }

    @Override
    public Map<String, String> answers(Long attemptId) {
        return new HashMap<>(answers.getOrDefault(attemptId, Map.of()));
    }

    @Override
    public List<String> depositKeys(Long examId) {
        return rows.values().stream().filter(row -> row.getExamId().equals(examId))
                .flatMap(row -> answers.getOrDefault(row.getId(), Map.of()).values().stream())
                .map(DEPOSIT_KEY::matcher).filter(Matcher::find).map(match -> match.group(1)).toList();
    }

    @Override
    public void addSignal(Long attemptId, SignalKind kind, Instant at) {
        signals.add(new Object[] {attemptId, kind, at});
    }

    @Override
    public Map<SignalKind, Long> signalCounts(Long attemptId) {
        Map<SignalKind, Long> counts = new EnumMap<>(SignalKind.class);
        signals.stream().filter(signal -> signal[0].equals(attemptId)).forEach(signal -> counts.merge((SignalKind) signal[1], 1L, Long::sum));
        return counts;
    }

    @Override
    public List<ExamAttempt> findOpenWithDeadlineBefore(Instant limit) {
        return rows.values().stream().filter(row -> row.getStatus() == AttemptStatus.IN_PROGRESS && row.getDeadlineAt().isBefore(limit))
                .sorted(Comparator.comparing(ExamAttempt::getDeadlineAt)).map(row -> row.toBuilder().build()).toList();
    }
}
