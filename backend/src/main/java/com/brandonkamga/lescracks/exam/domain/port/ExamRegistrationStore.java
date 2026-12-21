package com.brandonkamga.lescracks.exam.domain.port;

import com.brandonkamga.lescracks.exam.domain.model.ExamRegistration;

import java.util.List;
import java.util.Optional;
import java.util.Set;

public interface ExamRegistrationStore {

    Optional<ExamRegistration> find(Long examId, Long accountId);

    /** Only inside the exam: a registration of another exam is not found. */
    Optional<ExamRegistration> findInExam(Long examId, Long registrationId);

    /** The oldest request first, so the team answers in the order people asked. */
    List<ExamRegistration> listByExam(Long examId);

    /** The newest first; one query for all the member's exams. */
    List<ExamRegistration> listByAccount(Long accountId);

    /** The variants of the exam already kept for a candidate. */
    Set<Long> reservedVariants(Long examId);

    ExamRegistration save(ExamRegistration registration);
}
