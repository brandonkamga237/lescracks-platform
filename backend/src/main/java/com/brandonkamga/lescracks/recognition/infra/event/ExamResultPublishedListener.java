package com.brandonkamga.lescracks.recognition.infra.event;

import com.brandonkamga.lescracks.exam.domain.model.ExamResultPublished;
import com.brandonkamga.lescracks.recognition.application.ExamCertificateRules;

import org.springframework.context.event.EventListener;
import org.springframework.stereotype.Component;

/** Runs in the transaction that published the result, so a pass and its certificate go together. */
@Component
public class ExamResultPublishedListener {

    private final ExamCertificateRules rules;

    public ExamResultPublishedListener(ExamCertificateRules rules) {
        this.rules = rules;
    }

    @EventListener
    public void issueCertificate(ExamResultPublished published) {
        rules.onResultPublished(published.accountId(), published.examId(), published.examTitle(), published.attemptId(),
                published.passed(), published.distinction(), published.publishedAt());
    }
}
