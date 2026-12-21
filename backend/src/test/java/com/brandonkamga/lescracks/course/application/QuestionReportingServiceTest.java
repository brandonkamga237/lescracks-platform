package com.brandonkamga.lescracks.course.application;

import com.brandonkamga.lescracks.account.application.AccountDirectory;
import com.brandonkamga.lescracks.account.application.AccountSummary;
import com.brandonkamga.lescracks.course.domain.model.Lesson;
import com.brandonkamga.lescracks.course.domain.model.LessonKind;
import com.brandonkamga.lescracks.course.domain.port.QuestionReports;
import com.brandonkamga.lescracks.shared.exception.BadRequestException;
import com.brandonkamga.lescracks.shared.exception.NotFoundException;
import com.brandonkamga.lescracks.shared.exception.UnauthenticatedException;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import java.time.Clock;
import java.time.Instant;
import java.time.ZoneOffset;
import java.util.ArrayList;
import java.util.List;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

class QuestionReportingServiceTest {

    private static final Instant NOW = Instant.parse("2026-12-21T10:00:00Z");
    private static final Clock CLOCK = Clock.fixed(NOW, ZoneOffset.UTC);
    private static final String AWA = "awa@example.com";

    private record Report(Long account, Long question, String reason, Instant at) {
    }

    private final List<Report> kept = new ArrayList<>();
    private final QuestionReports reports = (account, question, reason, now) -> kept.add(new Report(account, question, reason, now));
    private final InMemoryCourses.Lessons lessons = new InMemoryCourses.Lessons();
    private final InMemoryCourses.Questions questions = new InMemoryCourses.Questions();
    private final AccountDirectory accounts = mock(AccountDirectory.class);
    private final QuestionReportingService service = new QuestionReportingServiceImpl(questions, reports, accounts, CLOCK);
    private Long question;

    @BeforeEach
    void setUp() {
        Lesson lesson = lessons.save(Lesson.create(1L, "stash", "Mettre de côté", LessonKind.READING, 0, NOW));
        new LessonPageServiceImpl(lessons, questions, CLOCK).savePage(1L, lesson.id(), new LessonPageDraft(null, "", """
                :::question stash1
                Que fait `git stash` ?

                ( ) Rien
                (x) Il range
                > Le travail n’est pas perdu.
                :::"""));
        question = questions.list(lesson.id()).get(0).id();
        questions.publishedLessons.add(lesson.id());
        when(accounts.find(AWA)).thenReturn(Optional.of(AccountSummary.builder().id(7L).email(AWA).build()));
    }

    @Test
    @DisplayName("a member's report is kept with the trimmed reason and the time")
    void keepsTheReport() {
        service.report(AWA, question, "  La réponse est discutable ");

        assertThat(kept).containsExactly(new Report(7L, question, "La réponse est discutable", NOW));
    }

    @Test
    @DisplayName("the reason is optional")
    void reasonIsOptional() {
        service.report(AWA, question, null);

        assertThat(kept).extracting(Report::reason).containsExactly("");
    }

    @Test
    @DisplayName("a visitor, and an address that is no account, cannot report")
    void needsAnAccount() {
        assertThatThrownBy(() -> service.report(null, question, "x")).isInstanceOf(UnauthenticatedException.class);
        assertThatThrownBy(() -> service.report("admin@example.com", question, "x")).isInstanceOf(UnauthenticatedException.class);
        assertThat(kept).isEmpty();
    }

    @Test
    @DisplayName("an unknown or unpublished question is not found")
    void unknownQuestion() {
        assertThatThrownBy(() -> service.report(AWA, 999L, "x")).isInstanceOf(NotFoundException.class);
    }

    @Test
    @DisplayName("a reason longer than 500 characters is refused")
    void longReason() {
        assertThatThrownBy(() -> service.report(AWA, question, "x".repeat(501))).isInstanceOf(BadRequestException.class);
        assertThat(kept).isEmpty();
    }
}
