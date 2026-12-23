package com.brandonkamga.lescracks.exam.application;

import com.brandonkamga.lescracks.account.application.AccountDirectory;
import com.brandonkamga.lescracks.account.application.AccountSummary;
import com.brandonkamga.lescracks.exam.domain.model.Exam;
import com.brandonkamga.lescracks.exam.domain.model.ExamRegistration;
import com.brandonkamga.lescracks.exam.domain.model.ExamVariant;
import com.brandonkamga.lescracks.exam.domain.model.PublishedExam;
import com.brandonkamga.lescracks.exam.domain.model.RegistrationStatus;
import com.brandonkamga.lescracks.exam.domain.port.ExamRegistrationStore;
import com.brandonkamga.lescracks.exam.domain.port.ExamStore;
import com.brandonkamga.lescracks.exam.domain.port.ExamVariantStore;
import com.brandonkamga.lescracks.shared.exception.BadRequestException;
import com.brandonkamga.lescracks.shared.exception.NotFoundException;

import java.time.Clock;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.Set;
import java.util.stream.Collectors;

public class ExamRegistrationServiceImpl implements ExamRegistrationService {

    private final ExamStore exams;
    private final ExamVariantStore variants;
    private final ExamRegistrationStore registrations;
    private final AccountDirectory accounts;
    private final Clock clock;

    public ExamRegistrationServiceImpl(ExamStore exams, ExamVariantStore variants, ExamRegistrationStore registrations, AccountDirectory accounts, Clock clock) {
        this.exams = exams;
        this.variants = variants;
        this.registrations = registrations;
        this.accounts = accounts;
        this.clock = clock;
    }

    @Override
    public Optional<RegistrationView> findRegistration(String slug, String email) {
        Optional<AccountSummary> member = email == null ? Optional.empty() : accounts.find(email);
        if (member.isEmpty()) return Optional.empty();
        PublishedExam open = exams.findPublishedBySlug(slug).orElseThrow(() -> new NotFoundException("Examen", "slug", slug));
        return registrations.find(open.exam().getId(), member.get().getId()).map(registration -> view(open.exam(), registration));
    }

    @Override
    public RegistrationView register(String slug, String email) {
        AccountSummary member = member(email);
        if (!member.isEmailVerified()) throw new BadRequestException("Vérifie ton adresse e-mail pour t’inscrire à un examen.");
        Exam exam = exams.findOpenBySlug(slug).orElseThrow(() -> new NotFoundException("Examen", "slug", slug)).exam();
        ExamRegistration registration = registrations.find(exam.getId(), member.getId()).orElse(null);
        if (registration == null) {
            registration = ExamRegistration.sign(exam.getId(), member.getId(), clock.instant());
        } else {
            registration.signAgain(clock.instant());
        }
        openRightAway(exam, registration);
        return view(exam, registrations.save(registration));
    }

    /**
     * A member with a verified address needs nobody's leave to sit an exam: the access opens with a variant of their own.
     * When every variant is taken, the signup waits for the team to add one and open it.
     */
    private void openRightAway(Exam exam, ExamRegistration registration) {
        List<ExamVariant> all = variants.list(exam.getId());
        if (all.isEmpty()) {
            registration.open(null, clock.instant());
            return;
        }
        Set<Long> reserved = registrations.reservedVariants(exam.getId());
        all.stream().map(ExamVariant::id).filter(id -> !reserved.contains(id)).findFirst()
                .ifPresent(free -> registration.open(free, clock.instant()));
    }

    @Override
    public RegistrationView withdraw(String slug, String email) {
        AccountSummary member = member(email);
        Exam exam = exams.findPublishedBySlug(slug).orElseThrow(() -> new NotFoundException("Examen", "slug", slug)).exam();
        ExamRegistration registration = registrations.find(exam.getId(), member.getId())
                .orElseThrow(() -> new NotFoundException("Inscription", "examen", slug));
        registration.withdraw(clock.instant());
        return view(exam, registrations.save(registration));
    }

    @Override
    public List<RegistrationView> listMine(String email) {
        Optional<AccountSummary> member = email == null ? Optional.empty() : accounts.find(email);
        if (member.isEmpty()) return List.of();
        List<ExamRegistration> mine = registrations.listByAccount(member.get().getId());
        Map<Long, Exam> byId = exams.findAll(mine.stream().map(ExamRegistration::getExamId).collect(Collectors.toSet()));
        return mine.stream().filter(registration -> stillConcerns(byId.get(registration.getExamId()), registration))
                .map(registration -> view(byId.get(registration.getExamId()), registration)).toList();
    }

    /** An exam taken offline can no longer be started: only an attempt already begun is still worth showing. */
    private static boolean stillConcerns(Exam exam, ExamRegistration registration) {
        return exam != null && (!exam.isRetired() || registration.getStatus() == RegistrationStatus.SITTING);
    }

    /** An administrator is not a member: they have no place in an exam. */
    private AccountSummary member(String email) {
        if (email == null) throw new BadRequestException("Connecte-toi avec ton compte pour t’inscrire.");
        return accounts.find(email).orElseThrow(() -> new BadRequestException("Seul un membre peut s’inscrire à un examen."));
    }

    private static RegistrationView view(Exam exam, ExamRegistration registration) {
        return new RegistrationView(exam.getSlug(), exam.getTitle(), registration.getStatus(), registration.getCreatedAt(), registration.getOpensAt());
    }
}
