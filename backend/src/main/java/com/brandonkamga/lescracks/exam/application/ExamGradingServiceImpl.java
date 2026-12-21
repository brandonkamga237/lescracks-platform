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
import java.util.Set;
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
        this.clock = clock;
    }

    @Override
    public List<AttemptLine> listAttempts(Long examId) {
        requireExam(examId);
        List<ExamAttempt> all = attempts.listByExam(examId);
        List<Long> ids = all.stream().map(ExamAttempt::getId).toList();
        Map<Long, AccountSummary> members = accounts.findAll(all.stream().map(ExamAttempt::getAccountId).collect(Collectors.toSet()));
        Map<Long, Long> graded = grades.countGraded(ids);
        Map<Long, ExamResult> published = results.findAll(ids);
        Map<Long, Long> toGrade = new HashMap<>();
        return all.stream().map(attempt -> {
            AccountSummary member = members.get(attempt.getAccountId());
            long gradable = toGrade.computeIfAbsent(attempt.getVersionId(), id -> gradable(version(id)));
            return new AttemptLine(attempt, member == null ? "" : name(member), member == null ? "" : member.getEmail(),
                    graded.getOrDefault(attempt.getId(), 0L).intValue(), (int) gradable, published.get(attempt.getId()));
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
                attempts.signalCounts(attemptId), ExamResult.pending(version, given), results.find(attemptId).orElse(null));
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
            next = now.plus(attempt.getNumber() == 1 ? FIRST_RETRY : LATER_RETRY);
            ExamRegistration registration = registrations.findInExam(examId, attempt.getRegistrationId())
                    .orElseThrow(() -> new NotFoundException("Inscription", "id", attempt.getRegistrationId()));
            registration.reopen(anotherVariant(examId, attempt.getAccountId()), next, now);
            registrations.save(registration);
        }
        AccountSummary member = accounts.require(attempt.getAccountId());
        mailer.send(new ExamResultEmail(member.getEmail(), member.getFirstName(), exam.getTitle(), exam.getSlug(), result.passed(),
                next == null ? null : next.atZone(ZoneOffset.UTC).toLocalDate()));
        events.resultPublished(new ExamResultPublished(attempt.getAccountId(), examId, exam.getTitle(), attemptId, result.passed(), result.distinction(),
                result.percent(), now));
        return result;
    }

    /** A variant nobody holds and this candidate never sat; failing that, one nobody holds; failing that, none. */
    private Long anotherVariant(Long examId, Long accountId) {
        Set<Long> held = registrations.reservedVariants(examId);
        Set<Long> sat = attempts.usedVariants(examId, accountId);
        List<Long> free = variants.list(examId).stream().map(ExamVariant::id).filter(id -> !held.contains(id)).toList();
        return free.stream().filter(id -> !sat.contains(id)).findFirst().or(() -> free.stream().findFirst()).orElse(null);
    }

    private void requireExam(Long examId) {
        if (exams.findById(examId).isEmpty()) throw new NotFoundException("Examen", "id", examId);
    }

    /** An attempt of this exam only: another exam's attempt is not found. */
    private ExamAttempt attempt(Long examId, Long attemptId) {
        return attempts.find(attemptId).filter(found -> found.getExamId().equals(examId))
                .orElseThrow(() -> new NotFoundException("Tentative", "id", attemptId));
    }

    private ExamVersion version(Long id) {
        return exams.findVersion(id).orElseThrow(() -> new NotFoundException("Version", "id", id));
    }

    private static long gradable(ExamVersion version) {
        return version.getContent().steps().stream().flatMap(step -> step.blocks().stream())
                .filter(block -> block.type().canScore() && block.points() > 0).count();
    }

    private static String name(AccountSummary member) {
        return (member.getFirstName() + " " + member.getLastName()).strip();
    }
}
