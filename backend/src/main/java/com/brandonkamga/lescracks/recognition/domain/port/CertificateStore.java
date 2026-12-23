package com.brandonkamga.lescracks.recognition.domain.port;

import com.brandonkamga.lescracks.recognition.domain.model.Certificate;

import java.util.Collection;
import java.util.List;
import java.util.Optional;

public interface CertificateStore {

    Optional<Certificate> findById(Long id);

    Optional<Certificate> findByCode(String code);

    List<Certificate> findAllById(Collection<Long> ids);

    /** By kind, then holder name. */
    List<Certificate> findByEvent(Long eventId);

    /** Issued ones, latest first. */
    List<Certificate> findIssuedTo(Long userId);

    /** In one statement; a draft whose holder already has that kind for the event is skipped. Returns how many were added. */
    int addDrafts(List<Certificate> drafts);

    /** Writes status, holder name and issue date of many attestations in one statement. */
    void saveAll(Collection<Certificate> certificates);

    /** Inserts an attestation that is already issued, such as an exam certificate. */
    Certificate insert(Certificate certificate);

    /** Whether this person holds a live (not revoked) certificate for the exam. */
    boolean existsLiveForExam(Long userId, Long examId);

    /** The certificate an exam attempt earned, revoked or not. */
    Optional<Certificate> findByAttempt(Long attemptId);

    void delete(Long id);
}
