package com.brandonkamga.lescracks.exam.application;

import com.brandonkamga.lescracks.account.application.AccountDirectory;
import com.brandonkamga.lescracks.account.application.AccountSummary;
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

class ExamGradingServiceTest {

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
    private final ExamGradingService service = new ExamGradingServiceImpl(exams, variants, registrations, attempts, grades, results, accounts, mailer, events, clock);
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
    @DisplayName("the team lists the attempts with the member's name and how far the grading went")
    void list() {
        List<AttemptLine> lines = service.listAttempts(exam);

        assertThat(lines).hasSize(1);
        assertThat(lines.get(0).name()).isEqualTo("Awa Ngono");
        assertThat(lines.get(0).graded()).isEqualTo(1);
        assertThat(lines.get(0).toGrade()).isEqualTo(2);
        assertThat(lines.get(0).result()).isNull();
        assertThatThrownBy(() -> service.listAttempts(99L)).isInstanceOf(NotFoundException.class);
    }

    @Test
    @DisplayName("a grader reads the answers, the grades so far and what is still to grade")
    void review() {
        AttemptReview review = service.requireAttempt(exam, attempt);

        assertThat(review.answers()).containsKeys("q1", "w1");
        assertThat(review.grades()).containsOnlyKeys("q1");
        assertThat(review.pending()).containsExactly("w1");
        assertThatThrownBy(() -> service.requireAttempt(99L, attempt)).isInstanceOf(NotFoundException.class);
    }

    @Test
    @DisplayName("a grade stays between zero and the points of its question, and only a scored question takes one")
    void grade() {
        service.grade(exam, attempt, "w1", 25, "solide");

        assertThat(grades.grades(attempt).get("w1").points()).isEqualTo(25);
        assertThat(grades.grades(attempt).get("w1").source()).isEqualTo(GradeSource.MANUAL);
        assertThatThrownBy(() -> service.grade(exam, attempt, "w1", 31, "")).isInstanceOf(BadRequestException.class);
        assertThatThrownBy(() -> service.grade(exam, attempt, "w1", -1, "")).isInstanceOf(BadRequestException.class);
        assertThatThrownBy(() -> service.grade(exam, attempt, "zz", 1, "")).isInstanceOf(NotFoundException.class);
    }

    @Test
    @DisplayName("nothing is published while a question still waits for its grade")
    void notYet() {
        assertThatThrownBy(() -> service.publish(exam, attempt)).isInstanceOf(ConflictException.class);

        verify(mailer, never()).send(any());
        assertThat(results.find(attempt)).isEmpty();
    }

    @Test
    @DisplayName("a pass is published, emailed and announced, and freezes the grades")
    void passed() {
        service.grade(exam, attempt, "w1", 30, "");

        ExamResult result = service.publish(exam, attempt);

        assertThat(result.passed()).isTrue();
        assertThat(result.percent()).isEqualTo(100);
        ArgumentCaptor<ExamResultEmail> email = ArgumentCaptor.forClass(ExamResultEmail.class);
        verify(mailer).send(email.capture());
        assertThat(email.getValue().passed()).isTrue();
        assertThat(email.getValue().nextAttempt()).isNull();
        ArgumentCaptor<ExamResultPublished> event = ArgumentCaptor.forClass(ExamResultPublished.class);
        verify(events).resultPublished(event.capture());
        assertThat(event.getValue().passed()).isTrue();
        assertThat(registrations.findInExam(exam, registration).orElseThrow().getStatus()).isEqualTo(RegistrationStatus.SITTING);
        assertThatThrownBy(() -> service.grade(exam, attempt, "w1", 1, "")).isInstanceOf(ConflictException.class);
        assertThatThrownBy(() -> service.publish(exam, attempt)).isInstanceOf(ConflictException.class);
    }

    @Test
    @DisplayName("a failure reopens the access in two weeks, with the other variant, and says so by email")
    void failed() {
        service.grade(exam, attempt, "w1", 5, "");

        ExamResult result = service.publish(exam, attempt);

        assertThat(result.passed()).isFalse();
        ExamRegistration reopened = registrations.findInExam(exam, registration).orElseThrow();
        assertThat(reopened.getStatus()).isEqualTo(RegistrationStatus.OPEN);
        assertThat(reopened.getOpensAt()).isEqualTo(NOW.plus(Duration.ofDays(14)));
        assertThat(reopened.getVariantId()).isEqualTo(variants.list(exam).get(1).id());
        ArgumentCaptor<ExamResultEmail> email = ArgumentCaptor.forClass(ExamResultEmail.class);
        verify(mailer).send(email.capture());
        assertThat(email.getValue().nextAttempt()).isEqualTo(LocalDate.of(2027, 1, 4));
    }

    @Test
    @DisplayName("after two failures the next attempt waits three months")
    void secondFailure() {
        service.grade(exam, attempt, "w1", 5, "");
        service.publish(exam, attempt);
        clock.advance(Duration.ofDays(15));
        sitting.start("linux", EMAIL);
        Long second = attempts.findByRegistration(registration).orElseThrow().getId();
        sitting.submit("linux", EMAIL, false, null);
        service.grade(exam, second, "w1", 0, "");

        service.publish(exam, second);

        assertThat(registrations.findInExam(exam, registration).orElseThrow().getOpensAt()).isEqualTo(clock.instant().plus(Duration.ofDays(90)));
        assertThat(Set.of(variants.list(exam).get(0).id(), variants.list(exam).get(1).id())).contains(registrations.findInExam(exam, registration).orElseThrow().getVariantId());
    }
}
