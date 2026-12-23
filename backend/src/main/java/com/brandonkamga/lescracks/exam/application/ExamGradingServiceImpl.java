package com.brandonkamga.lescracks.exam.application;

import com.brandonkamga.lescracks.account.application.AccountDirectory;
import com.brandonkamga.lescracks.account.application.AccountSummary;
import com.brandonkamga.lescracks.exam.domain.model.Block;
import com.brandonkamga.lescracks.exam.domain.model.Exam;
import com.brandonkamga.lescracks.exam.domain.model.ExamAttempt;
import com.brandonkamga.lescracks.exam.domain.model.ExamGrade;
import com.brandonkamga.lescracks.exam.domain.model.ExamRegistration;
import com.brandonkamga.lescracks.exam.domain.model.ExamResult;
import com.brandonkamga.lescracks.exam.domain.model.ExamResultPublished;
import com.brandonkamga.lescracks.exam.domain.model.ExamVariant;
import com.brandonkamga.lescracks.exam.domain.model.ExamVersion;
import com.brandonkamga.lescracks.exam.domain.model.AttemptStatus;
import com.brandonkamga.lescracks.exam.domain.model.GradeSource;
import com.brandonkamga.lescracks.exam.domain.port.ExamAttemptStore;
import com.brandonkamga.lescracks.exam.domain.port.ExamEvents;
import com.brandonkamga.lescracks.exam.domain.port.ExamGradeStore;
import com.brandonkamga.lescracks.exam.domain.port.ExamRegistrationStore;
import com.brandonkamga.lescracks.exam.domain.port.ExamResultStore;
import com.brandonkamga.lescracks.exam.domain.port.ExamStore;
import com.brandonkamga.lescracks.exam.domain.port.ExamVariantStore;
import com.brandonkamga.lescracks.mail.domain.ExamResultEmail;
import com.brandonkamga.lescracks.mail.domain.Mailer;
import com.brandonkamga.lescracks.shared.exception.BadRequestException;
import com.brandonkamga.lescracks.shared.exception.ConflictException;
import com.brandonkamga.lescracks.shared.exception.NotFoundException;

import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.time.ZoneOffset;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

public class ExamGradingServiceImpl implements ExamGradingService {

    /** The wait before a second attempt, then before each one after two failures. */
    static final Duration FIRST_RETRY = Duration.ofDays(14);
    static final Duration LATER_RETRY = Duration.ofDays(90);

    private final ExamStore exams;
    private final ExamVariantStore variants;
    private final ExamRegistrationStore registrations;
    private final ExamAttemptStore attempts;
    private final ExamGradeStore grades;
    private final ExamResultStore results;
    private final AccountDirectory accounts;
    private final Mailer mailer;
    private final ExamEvents events;
    private final VariantPicker picker;
    private final Clock clock;

    public ExamGradingServiceImpl(ExamStore exams, ExamVariantStore variants, ExamRegistrationStore registrations, ExamAttemptStore attempts,
                                  ExamGradeStore grades, ExamResultStore results, AccountDirectory accounts, Mailer mailer, ExamEvents events, Clock clock) {
        this.exams = exams;
        this.variants = variants;
        this.registrations = registrations;
        this.attempts = attempts;
        this.grades = grades;
        this.results = results;
        this.accounts = accounts;
        this.mailer = mailer;
        this.events = events;
        this.picker = new VariantPicker(variants, registrations, attempts);
        this.clock = clock;
    }

    @Override
    public List<AttemptLine> listAttempts(Long examId) {
        requireExam(examId);
        List<ExamAttempt> all = attempts.listByExam(examId);
        List<Long> ids = all.stream().map(ExamAttempt::getId).toList();
        Map<Long, AccountSummary> members = accounts.findAll(all.stream().map(ExamAttempt::getAccountId).collect(Collectors.toSet()));
        Map<Long, Map<String, ExamGrade>> given = grades.gradesOf(ids);
        Map<Long, ExamResult> published = results.findAll(ids);
        Map<Long, List<String>> scored = new HashMap<>();
        return all.stream().map(attempt -> {
            AccountSummary member = members.get(attempt.getAccountId());
            List<String> questions = scored.computeIfAbsent(attempt.getVersionId(), id -> version(id).scoredQuestions());
            Map<String, ExamGrade> marks = given.getOrDefault(attempt.getId(), Map.of());
            int graded = (int) questions.stream().filter(id -> marks.containsKey(id) && !marks.get(id).pending()).count();
            return new AttemptLine(attempt, member == null ? "" : name(member), member == null ? "" : member.getEmail(),
                    graded, questions.size(), published.get(attempt.getId()));
        }).toList();
    }

    @Override
    public AttemptReview requireAttempt(Long examId, Long attemptId) {
        ExamAttempt attempt = attempt(examId, attemptId);
        ExamVersion version = version(attempt.getVersionId());
        AccountSummary member = accounts.require(attempt.getAccountId());
        Map<String, ExamGrade> given = grades.grades(attemptId);
        Map<String, String> expected = attempt.getVariantId() == null ? Map.of()
                : variants.find(examId, attempt.getVariantId()).map(ExamVariant::answers).orElse(Map.of());
        return new AttemptReview(attempt, name(member), member.getEmail(), version, attempts.answers(attemptId), given, expected,
                attempts.signalCounts(attemptId), ExamResult.pending(version, given),
                exams.withdrawnQuestions(version.getId()), results.find(attemptId).orElse(null));
    }

    @Override
    public ExamGrade grade(Long examId, Long attemptId, String blockId, int points, String comment) {
        ExamAttempt attempt = attempt(examId, attemptId);
        if (attempt.getStatus() != AttemptStatus.SUBMITTED) throw new ConflictException("Cette tentative n’est pas encore envoyée.");
        if (results.find(attemptId).isPresent()) throw new ConflictException("Le résultat est publié : les notes ne bougent plus.");
        Block block = version(attempt.getVersionId()).getContent().steps().stream().flatMap(step -> step.blocks().stream())
                .filter(candidate -> candidate.id().equals(blockId) && candidate.type().canScore() && candidate.points() > 0).findFirst()
                .orElseThrow(() -> new NotFoundException("Question notée", "id", blockId));
        if (points < 0 || points > block.points()) throw new BadRequestException("Les points vont de 0 à " + block.points() + " pour cette question.");
        if (comment != null && comment.length() > 2000) throw new BadRequestException("Un commentaire tient en 2000 caractères.");
        ExamGrade grade = new ExamGrade(attemptId, blockId, points, GradeSource.MANUAL, comment, clock.instant());
        grades.save(grade);
        return grade;
    }

    @Override
    public ExamResult publish(Long examId, Long attemptId) {
        ExamAttempt attempt = attempt(examId, attemptId);
        if (attempt.getStatus() != AttemptStatus.SUBMITTED) throw new ConflictException("Cette tentative n’est pas encore envoyée.");
        if (results.find(attemptId).isPresent()) throw new ConflictException("Le résultat est déjà publié.");
        Exam exam = exams.findById(examId).orElseThrow(() -> new NotFoundException("Examen", "id", examId));
        Instant now = clock.instant();
        ExamResult result = results.save(ExamResult.publish(attemptId, version(attempt.getVersionId()), grades.grades(attemptId), now));

        Instant next = null;
        if (!result.passed()) {
            next = now.plus(attempts.countStanding(attempt.getRegistrationId()) <= 1 ? FIRST_RETRY : LATER_RETRY);
            ExamRegistration registration = registrations.findInExam(examId, attempt.getRegistrationId())
                    .orElseThrow(() -> new NotFoundException("Inscription", "id", attempt.getRegistrationId()));
            // With no variant left they keep their own, rather than sit an exam without its file.
            registration.reopen(picker.another(examId, attempt.getAccountId()).orElse(registration.getVariantId()), next, now);
            registrations.save(registration);
        }
        AccountSummary member = accounts.require(attempt.getAccountId());
        mailer.send(new ExamResultEmail(member.getEmail(), member.getFirstName(), exam.getTitle(), exam.getSlug(), result.passed(),
                next == null ? null : next.atZone(ZoneOffset.UTC).toLocalDate()));
        events.resultPublished(new ExamResultPublished(attempt.getAccountId(), examId, exam.getTitle(), attemptId, result.passed(), result.distinction(),
                result.percent(), now));
        return result;
    }

    private void requireExam(Long examId) {
        if (exams.findById(examId).isEmpty()) throw new NotFoundException("Examen", "id", examId);
    }

    /** An attempt of this exam only: another exam's attempt is not found. */
    private ExamAttempt attempt(Long examId, Long attemptId) {
        return attempts.find(attemptId).filter(found -> found.getExamId().equals(examId))
                .orElseThrow(() -> new NotFoundException("Tentative", "id", attemptId));
    }

    /** The version as it is scored: its withdrawn questions take no points. */
    private ExamVersion version(Long id) {
        return exams.findVersion(id).orElseThrow(() -> new NotFoundException("Version", "id", id)).without(exams.withdrawnQuestions(id));
    }

    private static String name(AccountSummary member) {
        return (member.getFirstName() + " " + member.getLastName()).strip();
    }
}
