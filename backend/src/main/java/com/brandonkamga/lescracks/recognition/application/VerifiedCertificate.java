package com.brandonkamga.lescracks.recognition.application;

import com.brandonkamga.lescracks.exam.application.ExamProof;
import com.brandonkamga.lescracks.recognition.domain.model.Certificate;

/** An attestation as its public page shows it; {@code proof} is only there for a live exam certificate. */
public record VerifiedCertificate(Certificate certificate, ExamProof proof, boolean expired) {
}
