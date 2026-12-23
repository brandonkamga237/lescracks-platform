package com.brandonkamga.lescracks.exam.application;

import com.brandonkamga.lescracks.account.application.AccountDirectory;
import com.brandonkamga.lescracks.account.application.AccountSummary;
import com.brandonkamga.lescracks.exam.domain.model.AttemptStatus;
import com.brandonkamga.lescracks.exam.domain.model.Block;
import com.brandonkamga.lescracks.exam.domain.model.BlockType;
import com.brandonkamga.lescracks.exam.domain.model.ExamContent;
import com.brandonkamga.lescracks.exam.domain.model.ExamRegistration;
import com.brandonkamga.lescracks.exam.domain.model.ExamResult;
import com.brandonkamga.lescracks.exam.domain.model.ExamResultPublished;
import com.brandonkamga.lescracks.exam.domain.model.ExamRules;
import com.brandonkamga.lescracks.exam.domain.model.ExamVariant;
import com.brandonkamga.lescracks.exam.domain.model.GradeSource;
import com.brandonkamga.lescracks.exam.domain.model.Presentation;
import com.brandonkamga.lescracks.exam.domain.model.RegistrationStatus;
import com.brandonkamga.lescracks.exam.domain.model.Step;
import com.brandonkamga.lescracks.exam.domain.port.ExamEvents;
import com.brandonkamga.lescracks.mail.domain.ExamAttemptCancelledEmail;
import com.brandonkamga.lescracks.mail.domain.ExamResultEmail;
import com.brandonkamga.lescracks.mail.domain.Mailer;
import com.brandonkamga.lescracks.shared.exception.BadRequestException;
import com.brandonkamga.lescracks.shared.exception.ConflictException;
import com.brandonkamga.lescracks.shared.exception.NotFoundException;
import com.brandonkamga.lescracks.taxonomy.application.TaxonomyService;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;

import java.time.Duration;
import java.time.Instant;
import java.time.LocalDate;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.Set;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

class ExamIncidentServiceTest {

    private static final Instant NOW = Instant.parse("2026-12-21T10:00:00Z");
    private static final String EMAIL = "awa@example.com";

    private final MovingClock clock = new MovingClock(NOW);
    private final InMemoryExamStore exams = new InMemoryExamStore();
    private final InMemoryExamVariantStore variants = new InMemoryExamVariantStore();
    private final InMemoryExamRegistrationStore registrations = new InMemoryExamRegistrationStore();
    private final InMemoryExamAttemptStore attempts = new InMemoryExamAttemptStore();
    private final InMemoryExamGradeStore grades = new InMemoryExamGradeStore();
    private final InMemoryExamResultStore results = new InMemoryExamResultStore();
    private final AccountDirectory accounts = mock(AccountDirectory.class);
    private final Mailer mailer = mock(Mailer.class);
    private final ExamEvents events = mock(ExamEvents.class);
    private final ExamAuthoringService authoring = new ExamAuthoringServiceImpl(exams, mock(TaxonomyService.class), clock);
    private final ExamSittingService sitting = new ExamSittingServiceImpl(exams, variants, registrations, attempts, grades, results, accounts, events, clock);
    private final ExamGradingService grading = new ExamGradingServiceImpl(exams, variants, registrations, attempts, grades, results, accounts, mailer, events, clock);
    private final ExamIncidentService service = new ExamIncidentServiceImpl(exams, variants, registrations, attempts, grades, results, accounts, mailer, events, clock);
    private Long exam;
    private Long attempt;
    private Long registration;

    @BeforeEach
    void aSentAttempt() {
        exam = authoring.create("Linux").exam().getId();
        Block quiz = new Block("q1", BlockType.QUIZ, "Laquelle ?", 10, List.of("a", "b"), List.of(1), "", "", List.of(), false);
        Block written = new Block("w1", BlockType.WRITTEN, "Explique.", 30, List.of(), List.of(), "", "", List.of(), true);
        authoring.save(exam, new ExamDraft("Linux", new Presentation("Résumé", List.of("Trier"), "", "", "", "", ""),
                new ExamRules(60, 70, 85, 7), new ExamContent(List.of(new Step("Explorer", 0, List.of(quiz, written))))));
        authoring.publish(exam);
        AccountSummary awa = AccountSummary.builder().id(7L).email(EMAIL).firstName("Awa").lastName("Ngono").emailVerified(true).build();
        when(accounts.find(EMAIL)).thenReturn(Optional.of(awa));
        when(accounts.require(7L)).thenReturn(awa);
        when(accounts.findAll(any())).thenReturn(Map.of(7L, awa));
        Long first = variants.save(ExamVariant.create(exam, "101", null, 0, Map.of(), NOW)).id();
        variants.save(ExamVariant.create(exam, "102", null, 0, Map.of(), NOW));
        ExamRegistration open = ExamRegistration.sign(exam, 7L, NOW);
        open.open(first, NOW);
        registration = registrations.save(open).getId();
        attempt = sitting.start("linux", EMAIL).attempt().getId();
        sitting.answer("linux", EMAIL, "q1", "[1]");
        sitting.answer("linux", EMAIL, "w1", "\"ma réponse\"");
        sitting.submit("linux", EMAIL, false, null);
    }

    @Test
    @DisplayName("a cancelled attempt does not count: the candidate starts again at once with another variant, and is told")
    void cancel() {
        service.cancelAttempt(exam, attempt);

        ExamRegistration reopened = registrations.findInExam(exam, registration).orElseThrow();
        assertThat(reopened.getStatus()).isEqualTo(RegistrationStatus.OPEN);
        assertThat(reopened.getVariantId()).isEqualTo(variants.list(exam).get(1).id());
        verify(mailer).send(any(ExamAttemptCancelledEmail.class));
        assertThat(sitting.findSitting("linux", EMAIL)).isEmpty();
        assertThat(attempts.countParticipants(List.of(exam))).isEmpty();
        assertThatThrownBy(() -> service.cancelAttempt(exam, attempt)).isInstanceOf(ConflictException.class);

        Long second = sitting.start("linux", EMAIL).attempt().getId();
        assertThat(attempts.find(second).orElseThrow().getNumber()).isEqualTo(2);
        sitting.submit("linux", EMAIL, false, null);
        grading.grade(exam, second, "q1", 0, "");
        grading.grade(exam, second, "w1", 0, "");
        grading.publish(exam, second);
        assertThat(registrations.findInExam(exam, registration).orElseThrow().getOpensAt()).isEqualTo(NOW.plus(Duration.ofDays(14)));
    }

    @Test
    @DisplayName("nothing is cancelled once the result is out, when no variant is left, or for an exam offline")
    void cancelRefused() {
        authoring.retire(exam);
        assertThatThrownBy(() -> service.cancelAttempt(exam, attempt)).isInstanceOf(ConflictException.class).hasMessageContaining("hors ligne");
        authoring.reopen(exam);

        ExamRegistration other = ExamRegistration.sign(exam, 8L, NOW);
        other.open(variants.list(exam).get(1).id(), NOW);
        Long holder = registrations.save(other).getId();
        assertThatThrownBy(() -> service.cancelAttempt(exam, attempt)).isInstanceOf(ConflictException.class).hasMessageContaining("variante");
        assertThat(attempts.find(attempt).orElseThrow().getStatus()).isEqualTo(AttemptStatus.SUBMITTED);
        ExamRegistration freed = registrations.findInExam(exam, holder).orElseThrow();
        freed.withdraw(NOW);
        registrations.save(freed);

        grading.grade(exam, attempt, "w1", 30, "");
        grading.publish(exam, attempt);
        assertThatThrownBy(() -> service.cancelAttempt(exam, attempt)).isInstanceOf(ConflictException.class).hasMessageContaining("publié");
    }

    @Test
    @DisplayName("a withdrawn question leaves the total, and turning a failure into a pass is emailed and announced")
    void withdraw() {
        grading.grade(exam, attempt, "w1", 5, "");
        grading.publish(exam, attempt);

        service.withdrawQuestion(exam, attempt, "w1");

        ExamResult result = results.find(attempt).orElseThrow();
        assertThat(result.passed()).isTrue();
        assertThat(result.maxPoints()).isEqualTo(10);
        assertThat(result.publishedAt()).isEqualTo(NOW);
        ExamRegistration registered = registrations.findInExam(exam, registration).orElseThrow();
        assertThat(registered.getStatus()).isEqualTo(RegistrationStatus.SITTING);
        assertThat(registered.getOpensAt()).isNull();
        ArgumentCaptor<ExamResultPublished> event = ArgumentCaptor.forClass(ExamResultPublished.class);
        verify(events, org.mockito.Mockito.times(2)).resultPublished(event.capture());
        assertThat(event.getAllValues()).extracting(ExamResultPublished::passed).containsExactly(false, true);
        verify(mailer, org.mockito.Mockito.times(2)).send(any(ExamResultEmail.class));
        assertThatThrownBy(() -> service.withdrawQuestion(exam, attempt, "w1")).isInstanceOf(ConflictException.class);
        assertThatThrownBy(() -> service.withdrawQuestion(exam, attempt, "q1")).isInstanceOf(ConflictException.class).hasMessageContaining("dernière");
        assertThatThrownBy(() -> service.withdrawQuestion(exam, attempt, "zz")).isInstanceOf(NotFoundException.class);
    }

    @Test
    @DisplayName("a withdrawn question never costs a candidate their result")
    void neverForTheWorse() {
        grading.grade(exam, attempt, "w1", 21, "");
        ExamResult before = grading.publish(exam, attempt);

        service.withdrawQuestion(exam, attempt, "q1");

        assertThat(before.passed()).isTrue();
        assertThat(results.find(attempt)).contains(before);
    }

    @Test
    @DisplayName("before the result, a withdrawn question no longer waits for a grade")
    void withdrawnBeforeTheResult() {
        service.withdrawQuestion(exam, attempt, "w1");

        assertThat(grading.requireAttempt(exam, attempt).pending()).isEmpty();
        assertThat(grading.requireAttempt(exam, attempt).withdrawn()).containsExactly("w1");
        assertThat(grading.listAttempts(exam).get(0).toGrade()).isEqualTo(1);
        assertThat(grading.listAttempts(exam).get(0).graded()).isEqualTo(1);
        assertThat(grading.publish(exam, attempt).percent()).isEqualTo(100);
    }
}
