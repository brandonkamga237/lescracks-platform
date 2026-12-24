package com.brandonkamga.lescracks.exam.domain.port;

import com.brandonkamga.lescracks.exam.domain.model.ExamAttempt;
import com.brandonkamga.lescracks.exam.domain.model.SignalKind;

import java.time.Instant;
import java.util.Collection;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.Set;

public interface ExamAttemptStore {

    Optional<ExamAttempt> find(Long id);

    /** The latest attempt of a registration that was not cancelled. */
    Optional<ExamAttempt> findByRegistration(Long registrationId);

    ExamAttempt save(ExamAttempt attempt);

    /** Every attempt of an exam, the oldest first, started or sent. */
    List<ExamAttempt> listByExam(Long examId);

    /** The variants this member already sat for this exam. */
    Set<Long> usedVariants(Long examId, Long accountId);

    /** How many different members sat each exam, one query for all of them; an exam nobody sat is absent. */
    Map<Long, Long> countParticipants(Collection<Long> examIds);

    /** The number of the last attempt of a registration, cancelled ones included; zero before the first. */
    int lastNumber(Long registrationId);

    /** How many attempts of a registration count, the cancelled ones left out. */
    int countStanding(Long registrationId);

    /** Keeps the last answer sent for a block, whatever it was before. */
    void saveAnswer(Long attemptId, String blockId, String answer, Instant at);

    void deleteAnswer(Long attemptId, String blockId);

    /** The answers of an attempt by block id, in one query. */
    Map<String, String> answers(Long attemptId);

    /** Where the files deposited for an exam are kept, all its attempts together. */
    List<String> depositKeys(Long examId);

    void addSignal(Long attemptId, SignalKind kind, Instant at);

    /** How many times each kind of signal was recorded. */
    Map<SignalKind, Long> signalCounts(Long attemptId);

    /** The attempts still open whose time, grace included, ran out before {@code limit}. */
    List<ExamAttempt> findOpenWithDeadlineBefore(Instant limit);
}
