package com.brandonkamga.lescracks.exam.application;

import com.brandonkamga.lescracks.account.application.AccountDirectory;
import com.brandonkamga.lescracks.exam.domain.model.Block;
import com.brandonkamga.lescracks.exam.domain.model.BlockType;
import com.brandonkamga.lescracks.exam.domain.model.Exam;
import com.brandonkamga.lescracks.exam.domain.model.ExamAttempt;
import com.brandonkamga.lescracks.exam.domain.model.AutoGrader;
import com.brandonkamga.lescracks.exam.domain.model.ExamGrade;
import com.brandonkamga.lescracks.exam.domain.model.ExamRegistration;
import com.brandonkamga.lescracks.exam.domain.model.ExamResult;
import com.brandonkamga.lescracks.exam.domain.model.ExamSubmitted;
import com.brandonkamga.lescracks.exam.domain.model.ExamVariant;
import com.brandonkamga.lescracks.exam.domain.model.ExamVersion;
import com.brandonkamga.lescracks.exam.domain.model.PublishedExam;
import com.brandonkamga.lescracks.exam.domain.model.RegistrationStatus;
import com.brandonkamga.lescracks.exam.domain.model.SignalKind;
import com.brandonkamga.lescracks.exam.domain.port.ExamAttemptStore;
import com.brandonkamga.lescracks.exam.domain.port.ExamEvents;
import com.brandonkamga.lescracks.exam.domain.port.ExamGradeStore;
import com.brandonkamga.lescracks.exam.domain.port.ExamResultStore;
import com.brandonkamga.lescracks.exam.domain.port.ExamRegistrationStore;
import com.brandonkamga.lescracks.exam.domain.port.ExamStore;
import com.brandonkamga.lescracks.exam.domain.port.ExamVariantStore;
import com.brandonkamga.lescracks.shared.exception.BadRequestException;
import com.brandonkamga.lescracks.shared.exception.ConflictException;
import com.brandonkamga.lescracks.shared.exception.NotFoundException;

import java.time.Clock;
import java.time.Instant;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.Optional;

public class ExamSittingServiceImpl implements ExamSittingService {

    /** A long answer fits well under this; the limit only stops a client from filling the table. */
    static final int MAX_ANSWER_CHARS = 100_000;

    private final ExamStore exams;
    private final ExamVariantStore variants;
    private final ExamRegistrationStore registrations;
    private final ExamAttemptStore attempts;
    private final ExamGradeStore grades;
    private final ExamResultStore results;
    private final SittingLookup lookup;
    private final ExamEvents events;
    private final Clock clock;

    public ExamSittingServiceImpl(ExamStore exams, ExamVariantStore variants, ExamRegistrationStore registrations, ExamAttemptStore attempts,
                                  ExamGradeStore grades, ExamResultStore results, AccountDirectory accounts, ExamEvents events, Clock clock) {
        this.exams = exams;
        this.variants = variants;
        this.registrations = registrations;
        this.attempts = attempts;
        this.grades = grades;
        this.results = results;
        this.lookup = new SittingLookup(exams, registrations, attempts, accounts);
        this.events = events;
        this.clock = clock;
    }

    @Override
    public Optional<Sitting> findSitting(String slug, String email) {
        SittingLookup.Place place = lookup.place(slug, email);
        return attempts.findByRegistration(place.registration().getId()).map(attempt -> sitting(place.exam(), place.registration(), attempt));
    }

    @Override
    public Sitting start(String slug, String email) {
        SittingLookup.Place place = lookup.place(slug, email);
        ExamRegistration registration = place.registration();
        PublishedExam open = exams.findPublishedBySlug(slug).orElseThrow(() -> new NotFoundException("Examen", "slug", slug));
        registration.startSitting(clock.instant());
        int number = attempts.findByRegistration(registration.getId()).map(last -> last.getNumber() + 1).orElse(1);
        ExamAttempt attempt = attempts.save(ExamAttempt.start(registration, open.version(), clock.instant()).toBuilder().number(number).build());
        registrations.save(registration);
        return sitting(place.exam(), registration, attempt);
    }

    @Override
    public void answer(String slug, String email, String blockId, String answerJson) {
        SittingLookup.Place place = lookup.place(slug, email);
        ExamAttempt attempt = lookup.attempt(place);
        attempt.requireWritable(clock.instant());
        Block block = block(attempt, blockId);
        if (block.type() == BlockType.DEPOSIT) throw new BadRequestException("Un dépôt se fait en envoyant le fichier.");
        if (answerJson == null) {
            attempts.deleteAnswer(attempt.getId(), blockId);
            return;
        }
        if (answerJson.length() > MAX_ANSWER_CHARS) throw new BadRequestException("Cette réponse est trop longue.");
        attempts.saveAnswer(attempt.getId(), blockId, answerJson, clock.instant());
    }

    @Override
    public void signal(String slug, String email, SignalKind kind) {
        ExamAttempt attempt = lookup.attempt(lookup.place(slug, email));
        // Nothing is recorded once it is over: the sitting is already read.
        if (attempt.inProgress()) attempts.addSignal(attempt.getId(), kind, clock.instant());
    }

    @Override
    public Sitting submit(String slug, String email, Boolean aiUsed, String aiNote) {
        SittingLookup.Place place = lookup.place(slug, email);
        ExamAttempt attempt = lookup.attempt(place);
        if (aiUsed == null) throw new BadRequestException("Dis si tu as utilisé une IA avant d’envoyer.");
        attempt.submit(aiUsed, aiNote, clock.instant());
        ExamAttempt sent = attempts.save(attempt);
        gradeByPlatform(sent);
        events.submitted(new ExamSubmitted(sent.getAccountId(), place.exam().getId(), place.exam().getTitle()));
        return sitting(place.exam(), place.registration(), sent);
    }

    @Override
    public Sitting requestReview(String slug, String email) {
        SittingLookup.Place place = lookup.place(slug, email);
        ExamAttempt attempt = lookup.attempt(place);
        ExamResult result = results.find(attempt.getId()).orElseThrow(() -> new ConflictException("Le résultat n’est pas encore publié."));
        results.save(result.askForReview(clock.instant()));
        return sitting(place.exam(), place.registration(), attempt);
    }

    @Override
    public List<Long> findOverdue() {
        return attempts.findOpenWithDeadlineBefore(clock.instant().minus(ExamAttempt.GRACE)).stream().map(ExamAttempt::getId).toList();
    }

    @Override
    public void closeOverdue(Long attemptId) {
        ExamAttempt attempt = attempts.find(attemptId).orElseThrow(() -> new NotFoundException("Tentative", "id", attemptId));
        if (!attempt.inProgress()) return;
        if (!attempt.graceIsOver(clock.instant())) throw new ConflictException("Cette tentative a encore du temps.");
        attempt.submitForTimeUp(clock.instant());
        attempts.save(attempt);
        gradeByPlatform(attempt);
        Exam exam = exams.findById(attempt.getExamId()).orElseThrow(() -> new NotFoundException("Examen", "id", attempt.getExamId()));
        events.submitted(new ExamSubmitted(attempt.getAccountId(), exam.getId(), exam.getTitle()));
    }

    private Sitting sitting(Exam exam, ExamRegistration registration, ExamAttempt attempt) {
        ExamVersion version = exams.findVersion(attempt.getVersionId()).orElseThrow(() -> new NotFoundException("Version", "id", attempt.getVersionId()));
        String file = attempt.getVariantId() == null ? null
                : variants.find(attempt.getExamId(), attempt.getVariantId()).filter(ExamVariant::hasFile).map(ExamVariant::fileName).orElse(null);
        ExamResult result = results.find(attempt.getId()).orElse(null);
        // Only a failure opens another try, and only while the registration still waits for it.
        Instant next = result != null && !result.passed() && registration.getStatus() == RegistrationStatus.OPEN ? registration.getOpensAt() : null;
        return new Sitting(exam.getSlug(), exam.getTitle(), attempt, version, attempts.answers(attempt.getId()), file, result, next);
    }

    /** What the platform can decide alone is graded at once; the rest waits for the team. */
    private void gradeByPlatform(ExamAttempt attempt) {
        ExamVersion version = exams.findVersion(attempt.getVersionId()).orElseThrow(() -> new NotFoundException("Version", "id", attempt.getVersionId()));
        Map<String, String> answers = attempts.answers(attempt.getId());
        Map<String, String> expected = attempt.getVariantId() == null ? Map.of()
                : variants.find(attempt.getExamId(), attempt.getVariantId()).map(ExamVariant::answers).orElse(Map.of());
        List<ExamGrade> marks = new ArrayList<>();
        version.getContent().steps().stream().flatMap(step -> step.blocks().stream()).forEach(block ->
                AutoGrader.grade(block, answers.get(block.id()), expected)
                        .ifPresent(mark -> marks.add(new ExamGrade(attempt.getId(), block.id(), mark.points(), mark.source(), "", clock.instant()))));
        grades.saveAll(marks);
    }

    /** A question of the version the attempt is pinned to, never of a newer one. */
    private Block block(ExamAttempt attempt, String blockId) {
        ExamVersion version = exams.findVersion(attempt.getVersionId()).orElseThrow(() -> new NotFoundException("Version", "id", attempt.getVersionId()));
        return version.getContent().steps().stream().flatMap(step -> step.blocks().stream())
                .filter(block -> block.id().equals(blockId) && block.type().asksAnswer()).findFirst()
                .orElseThrow(() -> new NotFoundException("Question", "id", blockId));
    }
}
