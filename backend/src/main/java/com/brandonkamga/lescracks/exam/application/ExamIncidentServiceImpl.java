package com.brandonkamga.lescracks.exam.application;

import com.brandonkamga.lescracks.account.application.AccountDirectory;
import com.brandonkamga.lescracks.account.application.AccountSummary;
import com.brandonkamga.lescracks.exam.domain.model.Exam;
import com.brandonkamga.lescracks.exam.domain.model.ExamAttempt;
import com.brandonkamga.lescracks.exam.domain.model.ExamGrade;
import com.brandonkamga.lescracks.exam.domain.model.ExamRegistration;
import com.brandonkamga.lescracks.exam.domain.model.ExamResult;
import com.brandonkamga.lescracks.exam.domain.model.ExamResultPublished;
import com.brandonkamga.lescracks.exam.domain.model.ExamVersion;
import com.brandonkamga.lescracks.exam.domain.port.ExamAttemptStore;
import com.brandonkamga.lescracks.exam.domain.port.ExamEvents;
import com.brandonkamga.lescracks.exam.domain.port.ExamGradeStore;
import com.brandonkamga.lescracks.exam.domain.port.ExamRegistrationStore;
import com.brandonkamga.lescracks.exam.domain.port.ExamResultStore;
import com.brandonkamga.lescracks.exam.domain.port.ExamStore;
import com.brandonkamga.lescracks.exam.domain.port.ExamVariantStore;
import com.brandonkamga.lescracks.mail.domain.ExamAttemptCancelledEmail;
import com.brandonkamga.lescracks.mail.domain.ExamResultEmail;
import com.brandonkamga.lescracks.mail.domain.Mailer;
import com.brandonkamga.lescracks.shared.exception.ConflictException;
import com.brandonkamga.lescracks.shared.exception.NotFoundException;

import java.time.Clock;
import java.time.Instant;
import java.util.ArrayList;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.stream.Collectors;

public class ExamIncidentServiceImpl implements ExamIncidentService {

    private final ExamStore exams;
    private final ExamRegistrationStore registrations;
    private final ExamAttemptStore attempts;
    private final ExamGradeStore grades;
    private final ExamResultStore results;
    private final VariantPicker picker;
    private final AccountDirectory accounts;
    private final Mailer mailer;
    private final ExamEvents events;
    private final Clock clock;

    public ExamIncidentServiceImpl(ExamStore exams, ExamVariantStore variants, ExamRegistrationStore registrations, ExamAttemptStore attempts,
                                   ExamGradeStore grades, ExamResultStore results, AccountDirectory accounts, Mailer mailer, ExamEvents events, Clock clock) {
        this.exams = exams;
        this.registrations = registrations;
        this.attempts = attempts;
        this.grades = grades;
        this.results = results;
        this.picker = new VariantPicker(variants, registrations, attempts);
        this.accounts = accounts;
        this.mailer = mailer;
        this.events = events;
        this.clock = clock;
    }

    @Override
    public void cancelAttempt(Long examId, Long attemptId) {
        Exam exam = exam(examId);
        ExamAttempt attempt = attempt(examId, attemptId);
        if (results.find(attemptId).isPresent()) throw new ConflictException("Le résultat est publié : cette tentative ne s’annule plus.");
        if (exam.isRetired()) throw new ConflictException("Cet examen est hors ligne : le candidat ne pourrait pas recommencer. Remets-le en ligne d’abord.");
        Instant now = clock.instant();
        attempt.cancel();
        ExamRegistration registration = registrations.findInExam(examId, attempt.getRegistrationId())
                .orElseThrow(() -> new NotFoundException("Inscription", "id", attempt.getRegistrationId()));
        Long variant = picker.another(examId, attempt.getAccountId()).orElse(null);
        if (variant == null && picker.hasVariants(examId)) {
            throw new ConflictException("Il ne reste aucune variante pour ce candidat : ajoute-en une avant d’annuler sa tentative.");
        }
        registration.reopen(variant, now, now);
        attempts.save(attempt);
        registrations.save(registration);
        AccountSummary member = accounts.require(attempt.getAccountId());
        mailer.send(new ExamAttemptCancelledEmail(member.getEmail(), member.getFirstName(), exam.getTitle(), exam.getSlug()));
    }

    @Override
    public void withdrawQuestion(Long examId, Long attemptId, String blockId) {
        Exam exam = exam(examId);
        Long versionId = attempt(examId, attemptId).getVersionId();
        ExamVersion version = exams.findVersion(versionId).orElseThrow(() -> new NotFoundException("Version", "id", versionId));
        Set<String> withdrawn = new HashSet<>(exams.withdrawnQuestions(versionId));
        if (withdrawn.contains(blockId)) throw new ConflictException("Cette question est déjà retirée.");
        if (version.without(withdrawn).scoredQuestions().stream().noneMatch(blockId::equals)) throw new NotFoundException("Question notée", "id", blockId);
        withdrawn.add(blockId);
        ExamVersion left = version.without(withdrawn);
        if (left.scoredQuestions().isEmpty()) throw new ConflictException("C’est la dernière question notée : annule plutôt les tentatives.");
        exams.withdrawQuestion(versionId, blockId, clock.instant());
        workOutAgain(exam, versionId, left);
    }

    private void workOutAgain(Exam exam, Long versionId, ExamVersion version) {
        Map<Long, ExamAttempt> sat = attempts.listByExam(exam.getId()).stream().filter(attempt -> attempt.getVersionId().equals(versionId))
                .collect(Collectors.toMap(ExamAttempt::getId, attempt -> attempt));
        Map<Long, ExamResult> published = results.findAll(sat.keySet());
        Map<Long, Map<String, ExamGrade>> given = grades.gradesOf(published.keySet());
        List<ExamResult> better = new ArrayList<>();
        List<ExamAttempt> nowPassed = new ArrayList<>();
        published.forEach((id, before) -> {
            ExamResult after = before.inFavourOf(ExamResult.publish(id, version, given.getOrDefault(id, Map.of()), before.publishedAt()));
            if (after.equals(before)) return;
            better.add(after);
            if (after.passed() && !before.passed()) nowPassed.add(sat.get(id));
        });
        results.replaceAll(better);
        if (nowPassed.isEmpty()) return;

        Map<Long, ExamResult> after = better.stream().collect(Collectors.toMap(ExamResult::attemptId, result -> result));
        Map<Long, ExamRegistration> signups = registrations.listByExam(exam.getId()).stream()
                .collect(Collectors.toMap(ExamRegistration::getId, registration -> registration));
        Map<Long, AccountSummary> members = accounts.findAll(nowPassed.stream().map(ExamAttempt::getAccountId).collect(Collectors.toSet()));
        for (ExamAttempt attempt : nowPassed) {
            ExamResult result = after.get(attempt.getId());
            ExamRegistration registration = signups.get(attempt.getRegistrationId());
            if (registration != null && registration.closeRetry(clock.instant())) registrations.save(registration);
            AccountSummary member = members.get(attempt.getAccountId());
            if (member != null) mailer.send(new ExamResultEmail(member.getEmail(), member.getFirstName(), exam.getTitle(), exam.getSlug(), true, null));
            events.resultPublished(new ExamResultPublished(attempt.getAccountId(), exam.getId(), exam.getTitle(), attempt.getId(), true,
                    result.distinction(), result.percent(), clock.instant()));
        }
    }

    private Exam exam(Long id) {
        return exams.findById(id).orElseThrow(() -> new NotFoundException("Examen", "id", id));
    }

    private ExamAttempt attempt(Long examId, Long attemptId) {
        return attempts.find(attemptId).filter(found -> found.getExamId().equals(examId))
                .orElseThrow(() -> new NotFoundException("Tentative", "id", attemptId));
    }
}
