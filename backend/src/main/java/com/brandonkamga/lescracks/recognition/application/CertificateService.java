package com.brandonkamga.lescracks.recognition.application;

import com.brandonkamga.lescracks.recognition.domain.model.Certificate;

import java.util.Collection;
import java.util.List;
import java.util.Optional;

/** Attestations: prepared from an event, issued by the admin, verified by anyone. */
public interface CertificateService {

    /**
     * Drafts an attestation for everyone the event recognises, skipping those who already have one:
     * project members (winner and podium included) for an event that takes projects, people marked
     * present otherwise. Returns the event's attestations.
     */
    List<CertificateView> prepare(Long eventId);

    List<CertificateView> listForEvent(Long eventId);

    /** Issues the drafts among these ids and emails each holder; anything else is left as it is. */
    List<Certificate> issue(Collection<Long> ids);

    /** The certificate an exam attempt earned, revoked or not; empty when it earned none. */
    Optional<Certificate> findForAttempt(Long attemptId);

    Certificate revoke(Long id);

    /** Removes a draft that should not exist; an issued attestation is revoked instead. */
    void discard(Long id);

    /** Issued and revoked attestations are public by their code; a draft is not. */
    Certificate verify(String code);

    List<Certificate> listMine(String email);

    /** Issued attestations of a member, for their public profile. */
    List<Certificate> listIssuedTo(Long userId);
}
