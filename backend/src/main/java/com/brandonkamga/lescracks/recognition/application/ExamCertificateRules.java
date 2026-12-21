package com.brandonkamga.lescracks.recognition.application;

import com.brandonkamga.lescracks.mail.domain.CertificateIssuedEmail;
import com.brandonkamga.lescracks.mail.domain.Mailer;
import com.brandonkamga.lescracks.member.application.Member;
import com.brandonkamga.lescracks.member.application.MemberDirectory;
import com.brandonkamga.lescracks.recognition.domain.model.Certificate;
import com.brandonkamga.lescracks.recognition.domain.model.CertificateCodes;
import com.brandonkamga.lescracks.recognition.domain.port.CertificateStore;

import java.time.Instant;

/**
 * A passed exam earns its certificate the moment the result is published, without a draft: the
 * team's grading is the review. One live certificate per member and exam, so a published result
 * that is replayed, or a second pass, issues nothing more.
 */
public class ExamCertificateRules {

    private final CertificateStore certificates;
    private final MemberDirectory people;
    private final Mailer mailer;

    public ExamCertificateRules(CertificateStore certificates, MemberDirectory people, Mailer mailer) {
        this.certificates = certificates;
        this.people = people;
        this.mailer = mailer;
    }

    public void onResultPublished(Long accountId, Long examId, String examTitle, Long attemptId, boolean passed, boolean distinction,
                                  Instant now) {
        if (!passed || certificates.existsLiveForExam(accountId, examId)) return;
        Member holder = people.require(accountId);
        Certificate certificate = certificates.insert(Certificate.examPassed(CertificateCodes.next(), accountId,
                CertificateServiceImpl.fullName(holder), examId, attemptId, examTitle, distinction, now));
        mailer.send(new CertificateIssuedEmail(holder.getEmail(), holder.getFirstName(), certificate.getTitle(), certificate.getCode()));
    }
}
