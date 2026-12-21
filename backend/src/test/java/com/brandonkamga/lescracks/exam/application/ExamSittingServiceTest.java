package com.brandonkamga.lescracks.exam.application;

import com.brandonkamga.lescracks.account.application.AccountDirectory;
import com.brandonkamga.lescracks.account.application.AccountSummary;
import com.brandonkamga.lescracks.exam.domain.model.AttemptStatus;
import com.brandonkamga.lescracks.exam.domain.model.Block;
import com.brandonkamga.lescracks.exam.domain.model.BlockType;
import com.brandonkamga.lescracks.exam.domain.model.ExamContent;
import com.brandonkamga.lescracks.exam.domain.model.ExamRegistration;
import com.brandonkamga.lescracks.exam.domain.model.ExamRules;
import com.brandonkamga.lescracks.exam.domain.model.ExamSubmitted;
import com.brandonkamga.lescracks.exam.domain.model.Presentation;
import com.brandonkamga.lescracks.exam.domain.model.RegistrationStatus;
import com.brandonkamga.lescracks.exam.domain.model.SignalKind;
import com.brandonkamga.lescracks.exam.domain.model.Step;
import com.brandonkamga.lescracks.exam.domain.port.ExamEvents;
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
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

class ExamSittingServiceTest {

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
    private final ExamEvents events = mock(ExamEvents.class);
    private final ExamAuthoringService authoring = new ExamAuthoringServiceImpl(exams, mock(TaxonomyService.class), clock);
    private final ExamSittingService service = new ExamSittingServiceImpl(exams, variants, registrations, attempts, grades, results, accounts, events, clock);
    private Long exam;
    private Long registration;

    @BeforeEach
    void anOpenAccess() {
        exam = authoring.create("Linux").exam().getId();
        Block written = new Block("w1", BlockType.WRITTEN, "Explique.", 10, List.of(), List.of(), "", "", List.of(), true);
        Block quiz = new Block("q1", BlockType.QUIZ, "Laquelle ?", 5, List.of("a", "b"), List.of(1), "", "", List.of(), false);
        Block text = new Block("t1", BlockType.TEXT, "Lis.", 0, List.of(), List.of(), "", "", List.of(), false);
        Block deposit = new Block("d1", BlockType.DEPOSIT, "Dépose.", 5, List.of(), List.of(), "", "", List.of(), false);
        authoring.save(exam, new ExamDraft("Linux", new Presentation("Résumé", List.of("Trier"), "", "", "", "", ""),
                new ExamRules(60, 70, 85, 7), new ExamContent(List.of(new Step("Explorer", 0, List.of(text, written, quiz, deposit))))));
        authoring.publish(exam);
        when(accounts.find(EMAIL)).thenReturn(java.util.Optional.of(AccountSummary.builder().id(7L).email(EMAIL).firstName("Awa").lastName("Ngono").emailVerified(true).build()));
        ExamRegistration open = ExamRegistration.sign(exam, 7L, NOW);
        open.open(null, NOW);
        registration = registrations.save(open).getId();
    }

    @Test
    @DisplayName("starting spends the access, pins the published version and sets the deadline")
    void start() {
        Sitting sitting = service.start("linux", EMAIL);

        assertThat(sitting.attempt().getDeadlineAt()).isEqualTo(NOW.plus(Duration.ofMinutes(60)));
        assertThat(sitting.version().getNumber()).isEqualTo(1);
        assertThat(registrations.findInExam(exam, registration).orElseThrow().getStatus()).isEqualTo(RegistrationStatus.SITTING);
        assertThatThrownBy(() -> service.start("linux", EMAIL)).isInstanceOf(ConflictException.class);
    }

    @Test
    @DisplayName("a registration the team has not opened cannot start")
    void notOpen() {
        ExamRegistration waiting = registrations.findInExam(exam, registration).orElseThrow();
        waiting.withdraw(NOW);
        registrations.save(waiting);

        assertThatThrownBy(() -> service.start("linux", EMAIL)).isInstanceOf(ConflictException.class);
        assertThat(service.findSitting("linux", EMAIL)).isEmpty();
    }

    @Test
    @DisplayName("the last answer wins, coming back reads it, and clearing it removes it")
    void answers() {
        service.start("linux", EMAIL);

        service.answer("linux", EMAIL, "q1", "[0]");
        service.answer("linux", EMAIL, "q1", "[1]");
        service.answer("linux", EMAIL, "w1", "\"ma réponse\"");

        Sitting back = service.findSitting("linux", EMAIL).orElseThrow();
        assertThat(back.answers()).containsEntry("q1", "[1]").containsEntry("w1", "\"ma réponse\"");

        service.answer("linux", EMAIL, "q1", null);
        assertThat(service.findSitting("linux", EMAIL).orElseThrow().answers()).containsOnlyKeys("w1");
    }

    @Test
    @DisplayName("only a question of the exam takes an answer: not a text, not a deposit, not a stranger")
    void unknownQuestions() {
        service.start("linux", EMAIL);

        assertThatThrownBy(() -> service.answer("linux", EMAIL, "t1", "\"x\"")).isInstanceOf(NotFoundException.class);
        assertThatThrownBy(() -> service.answer("linux", EMAIL, "zz", "\"x\"")).isInstanceOf(NotFoundException.class);
        assertThatThrownBy(() -> service.answer("linux", EMAIL, "d1", "\"x\"")).isInstanceOf(BadRequestException.class);
        assertThatThrownBy(() -> service.answer("linux", EMAIL, "w1", "x".repeat(ExamSittingServiceImpl.MAX_ANSWER_CHARS + 1))).isInstanceOf(BadRequestException.class);
    }

    @Test
    @DisplayName("once the time is up no answer is taken, but what was saved stays")
    void timeIsUp() {
        service.start("linux", EMAIL);
        service.answer("linux", EMAIL, "w1", "\"avant\"");

        clock.advance(Duration.ofMinutes(61));

        assertThatThrownBy(() -> service.answer("linux", EMAIL, "w1", "\"après\"")).isInstanceOf(ConflictException.class);
        assertThat(service.findSitting("linux", EMAIL).orElseThrow().answers()).containsEntry("w1", "\"avant\"");
    }

    @Test
    @DisplayName("sending asks whether an AI was used, freezes the attempt and tells the platform")
    void submit() {
        service.start("linux", EMAIL);
        assertThatThrownBy(() -> service.submit("linux", EMAIL, null, null)).isInstanceOf(BadRequestException.class);

        Sitting sent = service.submit("linux", EMAIL, false, null);

        assertThat(sent.attempt().getStatus()).isEqualTo(AttemptStatus.SUBMITTED);
        ArgumentCaptor<ExamSubmitted> event = ArgumentCaptor.forClass(ExamSubmitted.class);
        verify(events).submitted(event.capture());
        assertThat(event.getValue().accountId()).isEqualTo(7L);
        assertThat(event.getValue().examTitle()).isEqualTo("Linux");
        assertThatThrownBy(() -> service.answer("linux", EMAIL, "w1", "\"x\"")).isInstanceOf(ConflictException.class);
        assertThatThrownBy(() -> service.submit("linux", EMAIL, false, null)).isInstanceOf(ConflictException.class);
    }

    @Test
    @DisplayName("signals are recorded while the sitting runs, and not after")
    void signals() {
        Sitting sitting = service.start("linux", EMAIL);
        service.signal("linux", EMAIL, SignalKind.TAB_LEFT);
        service.signal("linux", EMAIL, SignalKind.PASTE_REFUSED);
        service.submit("linux", EMAIL, false, null);
        service.signal("linux", EMAIL, SignalKind.TAB_LEFT);

        assertThat(attempts.signalCounts(sitting.attempt().getId())).containsEntry(SignalKind.TAB_LEFT, 1L).containsEntry(SignalKind.PASTE_REFUSED, 1L);
    }

    @Test
    @DisplayName("an attempt left running is closed by the server once its grace is over, with what was saved")
    void overdue() {
        Long attempt = service.start("linux", EMAIL).attempt().getId();
        service.answer("linux", EMAIL, "w1", "\"gardé\"");

        clock.advance(Duration.ofMinutes(62));
        assertThat(service.findOverdue()).isEmpty();
        assertThatThrownBy(() -> service.closeOverdue(attempt)).isInstanceOf(ConflictException.class);

        clock.advance(Duration.ofMinutes(4));
        assertThat(service.findOverdue()).containsExactly(attempt);
        service.closeOverdue(attempt);

        Sitting closed = service.findSitting("linux", EMAIL).orElseThrow();
        assertThat(closed.attempt().getStatus()).isEqualTo(AttemptStatus.SUBMITTED);
        assertThat(closed.attempt().getSubmittedOnTime()).isFalse();
        assertThat(closed.answers()).containsEntry("w1", "\"gardé\"");
        assertThat(service.findOverdue()).isEmpty();
        service.closeOverdue(attempt);
        verify(events).submitted(org.mockito.ArgumentMatchers.any());
    }

    @Test
    @DisplayName("an attempt already sent is not announced again when the scheduler passes")
    void sentIsLeftAlone() {
        Long attempt = service.start("linux", EMAIL).attempt().getId();
        service.submit("linux", EMAIL, false, null);
        clock.advance(Duration.ofHours(3));

        service.closeOverdue(attempt);

        verify(events, org.mockito.Mockito.times(1)).submitted(org.mockito.ArgumentMatchers.any());
    }

    @Test
    @DisplayName("sending grades the picks at once and leaves what was written to the team")
    void gradedOnSending() {
        Long attempt = service.start("linux", EMAIL).attempt().getId();
        service.answer("linux", EMAIL, "q1", "[1]");
        service.answer("linux", EMAIL, "w1", "\"mon explication\"");

        service.submit("linux", EMAIL, false, null);

        assertThat(grades.grades(attempt)).containsOnlyKeys("q1");
        assertThat(grades.grades(attempt).get("q1").points()).isEqualTo(5);
    }

    @Test
    @DisplayName("an attempt closed by the server is graded like one that was sent")
    void gradedWhenClosed() {
        Long attempt = service.start("linux", EMAIL).attempt().getId();
        service.answer("linux", EMAIL, "q1", "[0]");
        clock.advance(Duration.ofMinutes(70));

        service.closeOverdue(attempt);

        assertThat(grades.grades(attempt).get("q1").points()).isZero();
    }

    @Test
    @DisplayName("a review is asked once the result is published, and only once")
    void review() {
        Long attempt = service.start("linux", EMAIL).attempt().getId();
        service.submit("linux", EMAIL, false, null);
        assertThatThrownBy(() -> service.requestReview("linux", EMAIL)).isInstanceOf(ConflictException.class);

        results.save(new com.brandonkamga.lescracks.exam.domain.model.ExamResult(attempt, 5, 20, 25, false, false, List.of(), NOW, null));
        Sitting asked = service.requestReview("linux", EMAIL);

        assertThat(asked.result().reviewRequestedAt()).isEqualTo(NOW);
        assertThatThrownBy(() -> service.requestReview("linux", EMAIL)).isInstanceOf(ConflictException.class);
    }

    @Test
    @DisplayName("the next attempt after a failure is the second one and starts only once its day has come")
    void secondAttempt() {
        Long first = service.start("linux", EMAIL).attempt().getId();
        service.submit("linux", EMAIL, false, null);
        ExamRegistration reopened = registrations.findInExam(exam, registration).orElseThrow();
        reopened.reopen(null, NOW.plus(Duration.ofDays(14)), NOW);
        registrations.save(reopened);
        results.save(new com.brandonkamga.lescracks.exam.domain.model.ExamResult(first, 5, 20, 25, false, false, List.of(), NOW, null));

        Sitting last = service.findSitting("linux", EMAIL).orElseThrow();
        assertThat(last.nextAttemptAt()).isEqualTo(NOW.plus(Duration.ofDays(14)));
        assertThatThrownBy(() -> service.start("linux", EMAIL)).isInstanceOf(ConflictException.class);

        clock.advance(Duration.ofDays(15));
        Sitting second = service.start("linux", EMAIL);

        assertThat(second.attempt().getNumber()).isEqualTo(2);
        assertThat(second.answers()).isEmpty();
        assertThat(second.result()).isNull();
    }
}
