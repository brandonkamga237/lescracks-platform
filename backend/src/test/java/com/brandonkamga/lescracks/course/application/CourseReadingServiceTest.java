package com.brandonkamga.lescracks.course.application;

import com.brandonkamga.lescracks.course.domain.model.RatingFigures;
import com.brandonkamga.lescracks.course.domain.model.CourseRating;
import com.brandonkamga.lescracks.account.application.AccountDirectory;
import com.brandonkamga.lescracks.account.application.AccountSummary;
import com.brandonkamga.lescracks.course.domain.model.CourseCompleted;
import com.brandonkamga.lescracks.course.domain.port.CourseEvents;
import com.brandonkamga.lescracks.course.domain.model.Lesson;
import com.brandonkamga.lescracks.course.domain.model.LessonQuestion;
import com.brandonkamga.lescracks.engagement.application.EngagementCounts;
import com.brandonkamga.lescracks.shared.exception.BadRequestException;
import com.brandonkamga.lescracks.shared.exception.NotFoundException;
import com.brandonkamga.lescracks.shared.paging.PageQuery;
import com.brandonkamga.lescracks.support.InMemoryTaxonomy;
import com.brandonkamga.lescracks.taxonomy.domain.model.Category;
import com.brandonkamga.lescracks.taxonomy.domain.model.Tag;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import java.time.Clock;
import java.time.Instant;
import java.time.ZoneOffset;
import java.util.List;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.when;

class CourseReadingServiceTest {

    private static final Clock CLOCK = Clock.fixed(Instant.parse("2026-12-21T10:00:00Z"), ZoneOffset.UTC);
    private static final String AWA = "awa@example.com";
    private static final String PAGE = """
            Le stash range le travail.

            :::question stash1
            Que fait `git stash` ?

            ( ) Rien
            (x) Il range
            > Le travail n’est pas perdu.
            :::

            :::question revert1
            Quelles commandes annulent un commit ?

            [x] git revert
            [x] git reset
            [ ] git add
            > Les deux premières.
            :::""";

    private final InMemoryCourses.Courses courses = new InMemoryCourses.Courses();
    private final InMemoryCourses.Lessons lessons = new InMemoryCourses.Lessons();
    private final InMemoryCourses.Questions questions = new InMemoryCourses.Questions();
    private final InMemoryCourses.Progress progress = new InMemoryCourses.Progress(lessons, questions);
    private final InMemoryCourses.Review review = new InMemoryCourses.Review(lessons, questions);
    private final InMemoryCourses.Ratings ratings = new InMemoryCourses.Ratings();
    private final InMemoryTaxonomy taxonomy = new InMemoryTaxonomy();
    private final AccountDirectory accounts = mock(AccountDirectory.class);
    private final CourseEvents events = mock(CourseEvents.class);
    private final CourseAuthoringService authoring = new CourseAuthoringServiceImpl(courses, lessons, taxonomy.service, mock(EngagementCounts.class), CLOCK);
    private final LessonPageService pages = new LessonPageServiceImpl(lessons, questions, CLOCK);
    private final CourseReadingService service = new CourseReadingServiceImpl(courses, lessons, questions, progress, review, ratings, taxonomy.service, accounts, events, CLOCK);
    private Category tools;
    private Tag git;
    private Long course;
    private Lesson stash;
    private Lesson intro;

    @BeforeEach
    void setUp() {
        tools = taxonomy.theme("Outils");
        git = taxonomy.tag("Git");
        course = authoring.create("Git").course().getId();
        authoring.update(course, new CourseDraft("Git", "Sauvegarder son travail", "", null, tools.getId(), List.of(git.getId()), null));
        intro = authoring.addLesson(course, "Introduction");
        stash = authoring.addLesson(course, "Mettre de côté");
        pages.savePage(course, stash.id(), new LessonPageDraft("", PAGE));
        when(accounts.find(AWA)).thenReturn(Optional.of(AccountSummary.builder().id(7L).email(AWA).build()));
    }

    private void publish() {
        authoring.publish(course);
        lessons.list(course).forEach(lesson -> questions.publishedLessons.add(lesson.id()));
    }

    private List<LessonQuestion> asked() {
        return questions.list(stash.id());
    }

    @Test
    @DisplayName("a draft is not readable: no listing, no page, no lesson, no answer")
    void draftsAreHidden() {
        assertThat(service.searchCourses(null, null, null, new PageQuery(0, 12), null).courses().items()).isEmpty();
        assertThatThrownBy(() -> service.requireCourse("git", null)).isInstanceOf(NotFoundException.class);
        assertThatThrownBy(() -> service.requireLesson("git", "mettre-de-cote", null)).isInstanceOf(NotFoundException.class);
        assertThatThrownBy(() -> service.answer(asked().get(0).id(), List.of(1), 1, null)).isInstanceOf(NotFoundException.class);
    }

    @Test
    @DisplayName("the sitemap holds each published course then its lessons, and nothing of a draft")
    void sitemap() {
        assertThat(service.listSitemap()).isEmpty();

        publish();
        lessons.publishedCourses.put(course, "git");

        assertThat(service.listSitemap()).extracting(SitemapPage::path).containsExactly("/cours/git", "/cours/git/introduction", "/cours/git/mettre-de-cote");
    }

    @Test
    @DisplayName("the catalogue lists published courses with their theme, tags and lesson count, and the themes and tags to filter by")
    void catalogue() {
        publish();

        CourseListing listing = service.searchCourses(null, null, null, new PageQuery(0, 12), null);

        assertThat(listing.courses().items()).hasSize(1);
        CourseCard card = listing.courses().items().get(0);
        assertThat(card.theme()).isEqualTo("Outils");
        assertThat(card.tags()).containsExactly("Git");
        assertThat(card.lessons()).isEqualTo(2);
        assertThat(card.done()).isNull();
        assertThat(listing.themes()).extracting(CourseListing.Facet::name).containsExactly("Outils");
        assertThat(listing.tags()).extracting(CourseListing.Facet::courses).containsExactly(1L);
        assertThat(service.searchCourses(tools.getId() + 99, null, null, new PageQuery(0, 12), null).courses().items()).isEmpty();
    }

    @Test
    @DisplayName("a lesson hands its questions without any right answer, and the body only references them")
    void lessonHidesTheAnswers() {
        publish();

        LessonReading reading = service.requireLesson("git", "mettre-de-cote", null);

        assertThat(reading.content().body()).contains("::question[").doesNotContain("Il range");
        assertThat(reading.questions()).hasSize(2);
        assertThat(reading.previous().slug()).isEqualTo("introduction");
        assertThat(reading.next()).isNull();
        assertThat(reading.done()).isFalse();
    }

    @Test
    @DisplayName("a wrong try says so without the answer, the second reveals it, a right one explains; a member's tries are kept")
    void answering() {
        publish();
        LessonQuestion single = asked().get(0);

        AnswerResult first = service.answer(single.id(), List.of(0), 1, AWA);
        AnswerResult second = service.answer(single.id(), List.of(0), 2, AWA);
        AnswerResult right = service.answer(single.id(), List.of(1), 1, AWA);

        assertThat(first).isEqualTo(new AnswerResult(false, false, null, null));
        assertThat(second.correct()).isFalse();
        assertThat(second.revealed()).isTrue();
        assertThat(second.rightChoices()).containsExactly(1);
        assertThat(second.explanation()).isEqualTo("Le travail n’est pas perdu.");
        assertThat(right.correct()).isTrue();
        assertThat(progress.attempts).hasSize(3);
        assertThat(progress.attempts.get(2).correct()).isTrue();
        assertThat(service.answer(asked().get(1).id(), List.of(0, 1), 1, null).correct()).isTrue();
        assertThat(progress.attempts).hasSize(3);
        assertThatThrownBy(() -> service.answer(single.id(), List.of(9), 1, AWA)).isInstanceOf(BadRequestException.class);
    }

    @Test
    @DisplayName("each lesson of a course tells its reading time and its number of questions")
    void sizes() {
        publish();

        List<CourseOverview.Line> lines = service.requireCourse("git", AWA).lessons();

        assertThat(lines).extracting(line -> line.size().questions()).containsExactly(0, 2);
        assertThat(lines).extracting(line -> line.size().readingMinutes()).containsExactly(1, 1);
    }

    @Test
    @DisplayName("a lesson with questions is done once each is answered right; the course offers to resume at the first lesson left")
    void progressFromAnswers() {
        publish();
        assertThat(service.requireCourse("git", AWA).resume()).isNull();

        service.answer(asked().get(0).id(), List.of(1), 1, AWA);
        assertThat(service.requireLesson("git", "mettre-de-cote", AWA).done()).isFalse();
        assertThat(service.requireLesson("git", "mettre-de-cote", AWA).solved()).containsExactly(asked().get(0).id());
        assertThat(service.requireCourse("git", AWA).resume()).isEqualTo("introduction");

        service.answer(asked().get(1).id(), List.of(0, 1), 1, AWA);
        CourseOverview overview = service.requireCourse("git", AWA);
        assertThat(overview.lessons()).extracting(CourseOverview.Line::done).containsExactly(false, true);
        assertThat(overview.resume()).isEqualTo("introduction");
        assertThat(service.searchCourses(null, null, null, new PageQuery(0, 12), AWA).courses().items().get(0).done()).isEqualTo(1);
    }

    @Test
    @DisplayName("a lesson without questions is finished by the member, one with questions is not")
    void finishing() {
        publish();

        assertThat(service.finish("git", "introduction", AWA).done()).isTrue();
        assertThat(service.requireCourse("git", AWA).resume()).isEqualTo("mettre-de-cote");
        assertThatThrownBy(() -> service.finish("git", "mettre-de-cote", AWA)).isInstanceOf(BadRequestException.class).hasMessageContaining("questions");
        assertThatThrownBy(() -> service.finish("git", "introduction", null)).isInstanceOf(BadRequestException.class);
    }

    @Test
    @DisplayName("the suite of a course is offered only when it is published")
    void next() {
        Long sequel = authoring.create("Git avancé").course().getId();
        authoring.update(course, new CourseDraft("Git", "Sauvegarder son travail", "", null, tools.getId(), List.of(git.getId()), sequel));
        publish();

        assertThat(service.requireCourse("git", null).next()).isNull();

        authoring.update(sequel, new CourseDraft("Git avancé", "La suite", "", null, tools.getId(), List.of(), null));
        authoring.addLesson(sequel, "Rebase");
        authoring.publish(sequel);

        assertThat(service.requireCourse("git", null).next()).isEqualTo(new CourseOverview.Next("git-avance", "Git avancé"));
    }

    @Test
    @DisplayName("a member's answer in a lesson puts the question into their review: tomorrow in the first box")
    void feedsTheReview() {
        publish();

        service.answer(asked().get(0).id(), List.of(0), 1, AWA);
        service.answer(asked().get(1).id(), List.of(0, 1), 1, null);

        assertThat(review.countDue(7L, CLOCK.instant())).isZero();
        assertThat(review.countDue(7L, CLOCK.instant().plusSeconds(86_400))).isEqualTo(1);
        assertThat(review.boxOf(7L, asked().get(0).id())).isEqualTo(1);
    }

    @Test
    @DisplayName("the course is announced complete once its last lesson is done, by finishing or by answering, and not before")
    void announcesACompletedCourse() {
        publish();
        lessons.publishedCourses.put(course, "git");
        service.finish("git", "introduction", AWA);
        verify(events, never()).completed(any());

        service.answer(asked().get(0).id(), List.of(1), 1, AWA);
        verify(events, never()).completed(any());

        service.answer(asked().get(1).id(), List.of(0, 1), 1, AWA);
        verify(events).completed(new CourseCompleted(7L, course, "Git"));
    }

    @Test
    @DisplayName("a visitor, a wrong answer or an unfinished lesson announce nothing")
    void announcesNothingElse() {
        publish();
        lessons.publishedCourses.put(course, "git");

        service.answer(asked().get(0).id(), List.of(1), 1, null);
        service.answer(asked().get(0).id(), List.of(0), 1, AWA);
        service.finish("git", "introduction", AWA);

        verify(events, never()).completed(any());
    }

    @Test
    @DisplayName("a course nobody rated has no average; once rated, the catalogue and its page show the members' own")
    void showsTheRating() {
        publish();
        assertThat(service.requireCourse("git", null).rating()).isEqualTo(RatingFigures.NONE);

        ratings.save(new CourseRating(course, 7L, 4, "", CLOCK.instant()));
        ratings.save(new CourseRating(course, 8L, 3, "", CLOCK.instant()));

        assertThat(service.requireCourse("git", null).rating()).isEqualTo(new RatingFigures(3.5, 2));
        assertThat(service.searchCourses(null, null, null, new PageQuery(0, 12), null).courses().items().get(0).rating()).isEqualTo(new RatingFigures(3.5, 2));
    }
}
