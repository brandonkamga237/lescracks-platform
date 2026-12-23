package com.brandonkamga.lescracks.exam.domain.model;

import com.brandonkamga.lescracks.shared.exception.ConflictException;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.Instant;

/** One member's signup for one exam. The team decides; the member may give up until they sit it. */
@Data
@Builder(toBuilder = true)
@NoArgsConstructor
@AllArgsConstructor
public class ExamRegistration {
    private Long id;
    private Long examId;
    private Long accountId;
    @Builder.Default
    private RegistrationStatus status = RegistrationStatus.PENDING;
    /** The variant kept for this candidate; empty while the access is not open, or when the exam has none. */
    private Long variantId;
    private Instant createdAt;
    private Instant decidedAt;
    /** After a failed attempt, the day the access opens again; empty when it is open now. */
    private Instant opensAt;

    public static ExamRegistration sign(Long examId, Long accountId, Instant now) {
        return ExamRegistration.builder().examId(examId).accountId(accountId).createdAt(now).build();
    }

    /** Signing up again after giving up asks the team again; a refusal stands. */
    public void signAgain(Instant now) {
        if (status == RegistrationStatus.REFUSED) throw new ConflictException("Ta demande a été refusée pour cet examen.");
        if (status != RegistrationStatus.WITHDRAWN) throw new ConflictException("Tu es déjà inscrit à cet examen.");
        status = RegistrationStatus.PENDING;
        decidedAt = null;
        createdAt = now;
    }

    public void open(Long variant, Instant now) {
        if (status != RegistrationStatus.PENDING) throw new ConflictException("Seule une inscription en attente peut ouvrir l’accès.");
        status = RegistrationStatus.OPEN;
        variantId = variant;
        decidedAt = now;
    }

    /** An attempt starts once: the access is spent, and the variant stays with the candidate. */
    public void startSitting(Instant now) {
        if (status != RegistrationStatus.OPEN) throw new ConflictException("Ton accès à cet examen n’est pas ouvert.");
        if (opensAt != null && now.isBefore(opensAt)) throw new ConflictException("Ta prochaine tentative s’ouvre plus tard.");
        status = RegistrationStatus.SITTING;
        decidedAt = now;
    }

    /** After a failed attempt: the same signup, with another variant, open from the given day. */
    public void reopen(Long variant, Instant from, Instant now) {
        if (status != RegistrationStatus.SITTING) throw new ConflictException("Seule une épreuve commencée peut rouvrir l’accès.");
        status = RegistrationStatus.OPEN;
        variantId = variant;
        opensAt = from;
        decidedAt = now;
    }

    /** A failure turned into a pass: the next attempt has no reason to stay open. False when another one already started. */
    public boolean closeRetry(Instant now) {
        if (status != RegistrationStatus.OPEN) return false;
        status = RegistrationStatus.SITTING;
        variantId = null;
        opensAt = null;
        decidedAt = now;
        return true;
    }

    public void refuse(Instant now) {
        if (status != RegistrationStatus.PENDING) throw new ConflictException("Seule une inscription en attente peut être refusée.");
        status = RegistrationStatus.REFUSED;
        decidedAt = now;
    }

    public void withdraw(Instant now) {
        if (status != RegistrationStatus.PENDING && status != RegistrationStatus.OPEN) {
            throw new ConflictException("Cette inscription ne peut plus être retirée.");
        }
        status = RegistrationStatus.WITHDRAWN;
        variantId = null;
        decidedAt = now;
    }
}
