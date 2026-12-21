package com.brandonkamga.lescracks.course.application;

import com.brandonkamga.lescracks.account.application.AccountDirectory;
import com.brandonkamga.lescracks.account.application.AccountSummary;
import com.brandonkamga.lescracks.course.domain.model.Lesson;
import com.brandonkamga.lescracks.course.domain.model.LessonKind;
import com.brandonkamga.lescracks.course.domain.model.LessonQuestion;
import com.brandonkamga.lescracks.shared.exception.NotFoundException;
import com.brandonkamga.lescracks.shared.exception.UnauthenticatedException;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.time.ZoneOffset;
import java.util.List;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

class CourseReviewServiceTest {

    private static final Instant NOW = Instant.parse("2026-12-21T10:00:00Z");
    private static final String AWA = "awa@example.com";
    private static final String PAGE = """
            :::question stash1
            Que fait `git stash` ?

            ( ) Rien
            (x) Il range
            > Le travail n’est pas perdu.
            :::""";

    private final InMemoryCourses.Lessons lessons = new InMemoryCourses.Lessons();
    private final InMemoryCourses.Questions questions = new InMemoryCourses.Questions();
    private final InMemoryCourses.Progress progress = new InMemoryCourses.Progress(lessons, questions);
    private final InMemoryCourses.Review review = new InMemoryCourses.Review(lessons, questions);
    private final AccountDirectory accounts = mock(AccountDirectory.class);
    private Instant clockAt = NOW;
    private final Clock clock = new Clock() {
        @Override public java.time.ZoneId getZone() { return ZoneOffset.UTC; }
        @Override public Clock withZone(java.time.ZoneId zone) { return this; }
        @Override public Instant instant() { return clockAt; }
    };
    private final CourseReviewService service = new CourseReviewServiceImpl(review, questions, progress, accounts, clock);
    private LessonQuestion question;

    @BeforeEach
    void setUp() {
        Lesson lesson = lessons.save(Lesson.create(1L, "stash", "Mettre de côté", LessonKind.READING, 0, NOW));
        new LessonPageServiceImpl(lessons, questions, clock).savePage(1L, lesson.id(), new LessonPageDraft(null, "", PAGE));
        question = questions.list(lesson.id()).get(0);
        questions.publishedLessons.add(lesson.id());
        when(accounts.find(AWA)).thenReturn(Optional.of(AccountSummary.builder().id(7L).email(AWA).build()));
        review.noteLessonAnswer(7L, question.id(), false, NOW);
    }

    @Test
    @DisplayName("nothing is due before the question's day, then it is offered with where it was met")
    void session() {
        assertThat(service.requireSession(AWA).due()).isZero();

        clockAt = NOW.plus(Duration.ofDays(1));
        ReviewSession session = service.requireSession(AWA);

        assertThat(session.due()).isEqualTo(1);
        assertThat(session.questions()).hasSize(1);
        assertThat(session.questions().get(0).question().stem()).isEqualTo("Que fait `git stash` ?");
        assertThat(session.questions().get(0).where().lessonTitle()).isEqualTo("Mettre de côté");
    }

    @Test
    @DisplayName("a right first try moves the question up a box and keeps the attempt; a miss sends it back")
    void answering() {
        clockAt = NOW.plus(Duration.ofDays(1));

        assertThat(service.answer(AWA, question.id(), List.of(1), 1).correct()).isTrue();
        assertThat(review.boxOf(7L, question.id())).isEqualTo(2);
        assertThat(progress.attempts).hasSize(1);

        clockAt = clockAt.plus(Duration.ofDays(3));
        assertThat(service.answer(AWA, question.id(), List.of(0), 1).correct()).isFalse();
        assertThat(review.boxOf(7L, question.id())).isEqualTo(1);
    }

    @Test
    @DisplayName("a second try on the same card, after a miss, does not move the question up")
    void secondTryDoesNotPromote() {
        clockAt = NOW.plus(Duration.ofDays(1));
        service.answer(AWA, question.id(), List.of(0), 1);

        AnswerResult second = service.answer(AWA, question.id(), List.of(1), 2);

        assertThat(second.correct()).isTrue();
        assertThat(review.boxOf(7L, question.id())).isEqualTo(1);
    }

    @Test
    @DisplayName("a visitor cannot review, and an unpublished question cannot be answered")
    void refused() {
        assertThatThrownBy(() -> service.requireSession(null)).isInstanceOf(UnauthenticatedException.class);
        assertThatThrownBy(() -> service.answer(null, question.id(), List.of(1), 1)).isInstanceOf(UnauthenticatedException.class);
        assertThatThrownBy(() -> service.answer(AWA, 999L, List.of(1), 1)).isInstanceOf(NotFoundException.class);
    }
}
