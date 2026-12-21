package com.brandonkamga.lescracks.recognition.application;

import com.brandonkamga.lescracks.mail.domain.CertificateIssuedEmail;
import com.brandonkamga.lescracks.mail.domain.Mailer;
import com.brandonkamga.lescracks.member.application.Member;
import com.brandonkamga.lescracks.member.application.MemberDirectory;
import com.brandonkamga.lescracks.recognition.domain.model.Certificate;
import com.brandonkamga.lescracks.recognition.domain.model.CertificateKind;
import com.brandonkamga.lescracks.recognition.domain.model.CertificateStatus;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;

import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

class ExamCertificateRulesTest {

    private static final Instant NOW = Instant.parse("2026-12-21T10:00:00Z");

    private final InMemoryRecognition.Certificates certificates = new InMemoryRecognition.Certificates();
    private final MemberDirectory people = mock(MemberDirectory.class);
    private final Mailer mailer = mock(Mailer.class);
    private final ExamCertificateRules rules = new ExamCertificateRules(certificates, people, mailer);

    @BeforeEach
    void setUp() {
        when(people.require(7L)).thenReturn(Member.builder().id(7L).email("awa@example.com").firstName("Awa").lastName("Diallo").build());
    }

    @Test
    @DisplayName("a passed exam issues the certificate at once, valid for three years, and tells the member")
    void issues() {
        rules.onResultPublished(7L, 3L, "Linux", 11L, true, false, NOW);

        List<Certificate> held = certificates.findIssuedTo(7L);
        assertThat(held).hasSize(1);
        Certificate certificate = held.get(0);
        assertThat(certificate.getKind()).isEqualTo(CertificateKind.EXAM);
        assertThat(certificate.getStatus()).isEqualTo(CertificateStatus.ISSUED);
        assertThat(certificate.getHolderName()).isEqualTo("Awa Diallo");
        assertThat(certificate.getExamId()).isEqualTo(3L);
        assertThat(certificate.getAttemptId()).isEqualTo(11L);
        assertThat(certificate.isDistinction()).isFalse();
        assertThat(certificate.getExpiresAt()).isAfter(NOW.plus(1000, ChronoUnit.DAYS));
        ArgumentCaptor<CertificateIssuedEmail> email = ArgumentCaptor.forClass(CertificateIssuedEmail.class);
        verify(mailer).send(email.capture());
        assertThat(email.getValue().code()).isEqualTo(certificate.getCode());
        assertThat(email.getValue().to()).isEqualTo("awa@example.com");
    }

    @Test
    @DisplayName("a distinction is written on the certificate")
    void distinction() {
        rules.onResultPublished(7L, 3L, "Linux", 11L, true, true, NOW);

        assertThat(certificates.findIssuedTo(7L).get(0).isDistinction()).isTrue();
        assertThat(certificates.findIssuedTo(7L).get(0).getTitle()).contains("avec distinction");
    }

    @Test
    @DisplayName("a failed exam issues nothing")
    void failed() {
        rules.onResultPublished(7L, 3L, "Linux", 11L, false, false, NOW);

        assertThat(certificates.findIssuedTo(7L)).isEmpty();
        verify(mailer, never()).send(org.mockito.ArgumentMatchers.any());
    }

    @Test
    @DisplayName("a second pass of the same exam issues no second certificate")
    void once() {
        rules.onResultPublished(7L, 3L, "Linux", 11L, true, false, NOW);
        rules.onResultPublished(7L, 3L, "Linux", 12L, true, true, NOW);

        assertThat(certificates.findIssuedTo(7L)).hasSize(1);
        verify(mailer, times(1)).send(org.mockito.ArgumentMatchers.any());
    }
}
