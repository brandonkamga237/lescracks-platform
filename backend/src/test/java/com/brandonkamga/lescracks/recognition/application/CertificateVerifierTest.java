package com.brandonkamga.lescracks.recognition.application;

import com.brandonkamga.lescracks.exam.application.ExamProof;
import com.brandonkamga.lescracks.exam.application.ExamProofs;
import com.brandonkamga.lescracks.exam.domain.model.StepResult;
import com.brandonkamga.lescracks.recognition.domain.model.Certificate;

import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import java.time.Clock;
import java.time.Instant;
import java.time.ZoneOffset;
import java.util.List;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

class CertificateVerifierTest {

    private static final Instant ISSUED = Instant.parse("2026-12-21T10:00:00Z");

    private final CertificateService certificates = mock(CertificateService.class);
    private final ExamProofs proofs = mock(ExamProofs.class);
    private final ExamProof proof = new ExamProof("linux", "Linux", List.of("Trier"), 180, true,
            List.of(new StepResult("Explorer", 9, 10, true)), false, null, List.of());

    private CertificateVerifier at(Instant now) {
        return new CertificateVerifier(certificates, proofs, Clock.fixed(now, ZoneOffset.UTC));
    }

    private Certificate examCertificate() {
        Certificate certificate = Certificate.examPassed("ABCDEFGHJK", 7L, "Awa Diallo", 3L, 11L, "Linux", false, ISSUED);
        when(certificates.verify("ABCDEFGHJK")).thenReturn(certificate);
        when(proofs.find(3L, 11L)).thenReturn(Optional.of(proof));
        return certificate;
    }

    @Test
    @DisplayName("an exam certificate carries the proof of its attempt")
    void proof() {
        examCertificate();

        VerifiedCertificate verified = at(ISSUED.plusSeconds(60)).findVerified("ABCDEFGHJK");

        assertThat(verified.proof()).isEqualTo(proof);
        assertThat(verified.expired()).isFalse();
    }

    @Test
    @DisplayName("past its three years it still opens, marked as expired")
    void expired() {
        examCertificate();

        assertThat(at(ISSUED.plusSeconds(3L * 366 * 24 * 3600)).findVerified("ABCDEFGHJK").expired()).isTrue();
    }

    @Test
    @DisplayName("a revoked exam certificate no longer shows the work behind it")
    void revoked() {
        Certificate certificate = examCertificate();
        certificate.revoke();

        VerifiedCertificate verified = at(ISSUED).findVerified("ABCDEFGHJK");

        assertThat(verified.proof()).isNull();
        assertThat(verified.certificate().getStatus().name()).isEqualTo("REVOKED");
    }
}
