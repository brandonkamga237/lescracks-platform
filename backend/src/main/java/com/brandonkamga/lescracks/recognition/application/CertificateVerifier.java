package com.brandonkamga.lescracks.recognition.application;

import com.brandonkamga.lescracks.exam.application.ExamProof;
import com.brandonkamga.lescracks.exam.application.ExamProofs;
import com.brandonkamga.lescracks.recognition.domain.model.Certificate;
import com.brandonkamga.lescracks.recognition.domain.model.CertificateKind;
import com.brandonkamga.lescracks.recognition.domain.model.CertificateStatus;

import java.time.Clock;
import java.time.Instant;

/** What anyone holding a code may read: the attestation, and for an exam what the candidate showed. */
public class CertificateVerifier {

    private final CertificateService certificates;
    private final ExamProofs proofs;
    private final Clock clock;

    public CertificateVerifier(CertificateService certificates, ExamProofs proofs, Clock clock) {
        this.certificates = certificates;
        this.proofs = proofs;
        this.clock = clock;
    }

    public VerifiedCertificate findVerified(String code) {
        Certificate certificate = certificates.verify(code);
        // A revoked certificate keeps its page, which says so, but no longer shows the work behind it.
        boolean shown = certificate.getKind() == CertificateKind.EXAM && certificate.getStatus() != CertificateStatus.REVOKED
                && certificate.getExamId() != null && certificate.getAttemptId() != null;
        ExamProof proof = shown ? proofs.find(certificate.getExamId(), certificate.getAttemptId()).orElse(null) : null;
        return new VerifiedCertificate(certificate, proof, certificate.isExpired(Instant.now(clock)));
    }
}
