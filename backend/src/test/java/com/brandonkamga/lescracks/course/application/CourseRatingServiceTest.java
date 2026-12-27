package com.brandonkamga.lescracks.course.application;

import com.brandonkamga.lescracks.account.application.AccountDirectory;
import com.brandonkamga.lescracks.account.application.AccountSummary;
import com.brandonkamga.lescracks.course.domain.model.Course;
import com.brandonkamga.lescracks.course.domain.model.CourseRating;
import com.brandonkamga.lescracks.course.domain.model.FeedbackSearch;
import com.brandonkamga.lescracks.course.domain.model.Lesson;
import com.brandonkamga.lescracks.course.domain.model.RatingFigures;
import com.brandonkamga.lescracks.course.domain.port.QuestionStatistics;
import com.brandonkamga.lescracks.engagement.application.EngagementStatistics;
import com.brandonkamga.lescracks.engagement.application.Readership;
import com.brandonkamga.lescracks.engagement.domain.model.TargetType;
import com.brandonkamga.lescracks.shared.exception.BadRequestException;
import com.brandonkamga.lescracks.shared.exception.NotFoundException;
import com.brandonkamga.lescracks.shared.exception.UnauthenticatedException;
import com.brandonkamga.lescracks.shared.paging.PageQuery;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import java.time.Clock;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneOffset;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.Set;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

/** A member rates a course, then the team reads it. */
class CourseRatingServiceTest {

    private static final Instant NOW = Instant.parse("2026-12-27T10:00:00Z");
    private static final Clock CLOCK = Clock.fixed(NOW, ZoneOffset.UTC);
    private static final String AWA = "awa@example.com";

    private final InMemoryCourses.Courses courses = new InMemoryCourses.Courses();
    private final InMemoryCourses.Lessons lessons = new InMemoryCourses.Lessons();
    private final InMemoryCourses.Progress progress = new InMemoryCourses.Progress(lessons, new InMemoryCourses.Questions());
    private final InMemoryCourses.Ratings ratings = new InMemoryCourses.Ratings();
    private final AccountDirectory accounts = mock(AccountDirectory.class);
    private final EngagementStatistics engagement = mock(EngagementStatistics.class);
    private final QuestionStatistics statistics = mock(QuestionStatistics.class);
    private final CourseRatingService service = new CourseRatingServiceImpl(courses, progress, ratings, accounts, CLOCK);
    private final CourseReceptionService reception = new CourseReceptionServiceImpl(courses, lessons, statistics, ratings, engagement, accounts, CLOCK);
    private Long course;
    private Lesson intro;

    @BeforeEach
    void setUp() {
        Course git = Course.builder().slug("git").title("Git").createdAt(NOW).updatedAt(NOW).build();
        git.edit("Git", "Résumé", "", null, NOW);
        git.file(1L, Set.of());
        git.publish(1, NOW);
        course = courses.save(git).getId();
        intro = lessons.save(Lesson.create(course, "intro", "Introduction", 0, NOW));
        AccountSummary awa = AccountSummary.builder().id(7L).email(AWA).firstName("Awa").lastName("T").build();
        when(accounts.find(AWA)).thenReturn(Optional.of(awa));
        when(accounts.findAll(Set.of(7L))).thenReturn(Map.of(7L, awa));
    }

    @Test
    @DisplayName("a member rates a course only once started, then their rating is kept with the trimmed comment")
    void ratesOnceStarted() {
        assertThat(service.findMine("git", AWA)).isEqualTo(MyRating.CLOSED);
        assertThatThrownBy(() -> service.rate("git", 4, "", AWA)).isInstanceOf(BadRequestException.class);

        progress.complete(7L, intro.id(), NOW);
        assertThat(service.findMine("git", AWA)).isEqualTo(new MyRating(true, null, ""));

        service.rate("git", 4, "  Clair  ", AWA);
        assertThat(ratings.find(course, 7L)).contains(new CourseRating(course, 7L, 4, "Clair", NOW));
        assertThat(service.findMine("git", AWA)).isEqualTo(new MyRating(true, 4, "Clair"));
    }

    @Test
    @DisplayName("zero or six stars, a comment too long, an unknown course and an account that is not a member are refused")
    void refuses() {
        progress.complete(7L, intro.id(), NOW);
        assertThatThrownBy(() -> service.rate("git", 0, "", AWA)).isInstanceOf(BadRequestException.class);
        assertThatThrownBy(() -> service.rate("git", 6, "", AWA)).isInstanceOf(BadRequestException.class);
        assertThatThrownBy(() -> service.rate("git", 5, "x".repeat(1001), AWA)).isInstanceOf(BadRequestException.class);
        assertThatThrownBy(() -> service.rate("rust", 5, "", AWA)).isInstanceOf(NotFoundException.class);
        assertThatThrownBy(() -> service.rate("git", 5, "", "admin@example.com")).isInstanceOf(UnauthenticatedException.class);
        assertThat(service.findMine("git", "admin@example.com")).isEqualTo(MyRating.CLOSED);
        assertThat(ratings.spread(course)).isEmpty();
    }

    @Test
    @DisplayName("the team reads each rating with its course and its author, and the readers of the last thirty days")
    void teamReads() {
        ratings.save(new CourseRating(course, 7L, 4, "Clair", NOW));
        Readership readers = new Readership(12, 5, List.of(new Readership.Day(LocalDate.parse("2026-12-26"), 12)));
        when(engagement.readership(TargetType.LESSON, List.of(intro.id()), LocalDate.parse("2026-11-28"))).thenReturn(readers);
        when(engagement.countReaders(TargetType.LESSON, Map.of(intro.id(), course))).thenReturn(Map.of(course, 12));
        when(statistics.reach(course)).thenReturn(new QuestionStatistics.Reach(5, 2));

        assertThat(reception.searchFeedback(new FeedbackSearch(null, null, true), new PageQuery(0, 20)).items())
                .containsExactly(new CourseReception.Feedback(new CourseRating(course, 7L, 4, "Clair", NOW), "Git", "Awa T", AWA));
        assertThat(reception.requireReception(course)).isEqualTo(new CourseReception(readers, 5, 2, new RatingFigures(4.0, 1), Map.of(4, 1)));
        assertThat(reception.listFigures()).containsExactly(new CourseReception.Line(course, 12, new RatingFigures(4.0, 1)));
        assertThatThrownBy(() -> reception.requireReception(99L)).isInstanceOf(NotFoundException.class);
    }
}
