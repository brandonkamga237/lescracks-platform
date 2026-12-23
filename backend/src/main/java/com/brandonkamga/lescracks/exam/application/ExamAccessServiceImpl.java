package com.brandonkamga.lescracks.exam.application;

import com.brandonkamga.lescracks.account.application.AccountDirectory;
import com.brandonkamga.lescracks.account.application.AccountSummary;
import com.brandonkamga.lescracks.exam.domain.model.Exam;
import com.brandonkamga.lescracks.exam.domain.model.ExamRegistration;
import com.brandonkamga.lescracks.exam.domain.model.ExamVariant;
import com.brandonkamga.lescracks.exam.domain.port.ExamRegistrationStore;
import com.brandonkamga.lescracks.exam.domain.port.ExamStore;
import com.brandonkamga.lescracks.exam.domain.port.ExamVariantStore;
import com.brandonkamga.lescracks.mail.domain.ExamAccessEmail;
import com.brandonkamga.lescracks.mail.domain.Mailer;
import com.brandonkamga.lescracks.shared.exception.ConflictException;
import com.brandonkamga.lescracks.shared.exception.NotFoundException;

import java.time.Clock;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.stream.Collectors;

public class ExamAccessServiceImpl implements ExamAccessService {

    private final ExamStore exams;
    private final ExamVariantStore variants;
    private final ExamRegistrationStore registrations;
    private final AccountDirectory accounts;
    private final Mailer mailer;
    private final Clock clock;

    public ExamAccessServiceImpl(ExamStore exams, ExamVariantStore variants, ExamRegistrationStore registrations, AccountDirectory accounts,
                                 Mailer mailer, Clock clock) {
        this.exams = exams;
        this.variants = variants;
        this.registrations = registrations;
        this.accounts = accounts;
        this.mailer = mailer;
        this.clock = clock;
    }

    @Override
    public List<RegistrationLine> listRegistrations(Long examId) {
        exam(examId);
        List<ExamRegistration> asked = registrations.listByExam(examId);
        Map<Long, AccountSummary> members = accounts.findAll(asked.stream().map(ExamRegistration::getAccountId).collect(Collectors.toSet()));
        Map<Long, String> labels = variants.list(examId).stream().collect(Collectors.toMap(ExamVariant::id, ExamVariant::label));
        return asked.stream().map(registration -> line(registration, members.get(registration.getAccountId()), labels)).toList();
    }

    @Override
    public RegistrationLine openAccess(Long examId, Long registrationId) {
        Exam exam = exam(examId);
        if (exams.findLatestPublished(examId).isEmpty()) throw new ConflictException("Publie une version de l’examen avant d’ouvrir un accès.");
        if (exam.isRetired()) throw new ConflictException("Cet examen est hors ligne : remets-le en ligne avant d’ouvrir un accès.");
        ExamRegistration registration = registration(examId, registrationId);
        List<ExamVariant> all = variants.list(examId);
        Long kept = null;
        if (!all.isEmpty()) {
            Set<Long> reserved = registrations.reservedVariants(examId);
            kept = all.stream().map(ExamVariant::id).filter(id -> !reserved.contains(id)).findFirst()
                    .orElseThrow(() -> new ConflictException("Il ne reste aucune variante pour ce candidat : ajoute-en une avant d’ouvrir l’accès."));
        }
        registration.open(kept, clock.instant());
        ExamRegistration saved = registrations.save(registration);
        AccountSummary member = member(saved);
        mailer.send(new ExamAccessEmail(member.getEmail(), member.getFirstName(), exam.getTitle(), exam.getSlug()));
        return line(saved, member, all.stream().collect(Collectors.toMap(ExamVariant::id, ExamVariant::label)));
    }

    @Override
    public RegistrationLine refuse(Long examId, Long registrationId) {
        exam(examId);
        ExamRegistration registration = registration(examId, registrationId);
        registration.refuse(clock.instant());
        ExamRegistration saved = registrations.save(registration);
        return line(saved, member(saved), Map.of());
    }

    private Exam exam(Long id) {
        return exams.findById(id).orElseThrow(() -> new NotFoundException("Examen", "id", id));
    }

    private ExamRegistration registration(Long examId, Long id) {
        return registrations.findInExam(examId, id).orElseThrow(() -> new NotFoundException("Inscription", "id", id));
    }

    private AccountSummary member(ExamRegistration registration) {
        return accounts.require(registration.getAccountId());
    }

    private static RegistrationLine line(ExamRegistration registration, AccountSummary member, Map<Long, String> labels) {
        String name = member == null ? "" : (member.getFirstName() + " " + member.getLastName()).strip();
        return new RegistrationLine(registration, name, member == null ? "" : member.getEmail(),
                registration.getVariantId() == null ? null : labels.get(registration.getVariantId()));
    }
}
