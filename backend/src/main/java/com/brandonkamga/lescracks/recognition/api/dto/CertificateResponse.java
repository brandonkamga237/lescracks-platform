package com.brandonkamga.lescracks.recognition.api.dto;

import com.brandonkamga.lescracks.exam.application.ExamProof;
import com.brandonkamga.lescracks.recognition.application.VerifiedCertificate;
import com.brandonkamga.lescracks.recognition.domain.model.Certificate;
import com.brandonkamga.lescracks.recognition.domain.model.CertificateKind;
import com.brandonkamga.lescracks.recognition.domain.model.CertificateStatus;

import java.time.Instant;
import java.util.List;

/** An attestation as anyone checking it sees it: no email, no internal ids beyond the event. */
public record CertificateResponse(String code, CertificateKind kind, String holderName, String title, String detail,
                                  Long eventId, Instant eventDate, Instant issuedAt, boolean revoked, ExamPart exam) {

    /** The exam side of a certificate; the fields after {@code expired} are there only on the public page of a live one. */
    public record ExamPart(boolean distinction, Instant expiresAt, boolean expired, String examSlug, List<String> skills,
                           Integer durationMinutes, Boolean individualSubject, List<StepPart> steps, Boolean aiUsed, String aiNote,
                           List<String> remarks) {
    }

    /** A step is acquired or to be reviewed; a score is never shown to others. */
    public record StepPart(String title, boolean acquired) {
    }

    public static CertificateResponse of(Certificate certificate) {
        return build(certificate, certificate.getKind() == CertificateKind.EXAM
                ? new ExamPart(certificate.isDistinction(), certificate.getExpiresAt(), certificate.isExpired(Instant.now()),
                        null, null, null, null, null, null, null, null) : null);
    }

    public static CertificateResponse of(VerifiedCertificate verified) {
        Certificate certificate = verified.certificate();
        if (certificate.getKind() != CertificateKind.EXAM) return build(certificate, null);
        ExamProof proof = verified.proof();
        ExamPart exam = proof == null
                ? new ExamPart(certificate.isDistinction(), certificate.getExpiresAt(), verified.expired(), null, null, null, null, null,
                        null, null, null)
                : new ExamPart(certificate.isDistinction(), certificate.getExpiresAt(), verified.expired(), proof.examSlug(), proof.skills(),
                        proof.durationMinutes(), proof.individualSubject(),
                        proof.steps().stream().map(step -> new StepPart(step.title(), step.acquired())).toList(), proof.aiUsed(),
                        proof.aiNote(), proof.remarks());
        return build(certificate, exam);
    }

    private static CertificateResponse build(Certificate certificate, ExamPart exam) {
        return new CertificateResponse(certificate.getCode(), certificate.getKind(), certificate.getHolderName(), certificate.getTitle(),
                certificate.getDetail(), certificate.getEventId(), certificate.getEventDate(), certificate.getIssuedAt(),
                certificate.getStatus() == CertificateStatus.REVOKED, exam);
    }
}
