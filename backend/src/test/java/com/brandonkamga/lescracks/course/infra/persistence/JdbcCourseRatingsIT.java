package com.brandonkamga.lescracks.course.infra.persistence;

import com.brandonkamga.lescracks.account.domain.model.Account;
import com.brandonkamga.lescracks.account.domain.port.AccountStore;
import com.brandonkamga.lescracks.course.domain.model.Course;
import com.brandonkamga.lescracks.course.domain.model.CourseRating;
import com.brandonkamga.lescracks.course.domain.model.FeedbackSearch;
import com.brandonkamga.lescracks.course.domain.model.Lesson;
import com.brandonkamga.lescracks.course.domain.model.RatingFigures;
import com.brandonkamga.lescracks.course.domain.port.CourseRatings;
import com.brandonkamga.lescracks.course.domain.port.CourseStore;
import com.brandonkamga.lescracks.course.domain.port.LessonStore;
import com.brandonkamga.lescracks.shared.paging.PageQuery;
import com.brandonkamga.lescracks.support.PostgresIT;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.List;
import java.util.Map;

import static org.assertj.core.api.Assertions.assertThat;

@Transactional
class JdbcCourseRatingsIT extends PostgresIT {

    private static final Instant NOW = Instant.parse("2026-12-27T10:00:00Z");
    private static final PageQuery FIRST = new PageQuery(0, 10);

    @Autowired private CourseRatings ratings;
    @Autowired private CourseStore courses;
    @Autowired private LessonStore lessons;
    @Autowired private AccountStore accounts;

    private Long git;
    private Long java;
    private Long awa;
    private Long kofi;

    private Long course(String slug) {
        return courses.save(Course.builder().slug(slug).title(slug).createdAt(NOW).updatedAt(NOW).build()).getId();
    }

    private Long account(String name) {
        return accounts.save(Account.builder().email(name + ".ratings@example.com").firstName(name).lastName("T").passwordHash("h").build()).getId();
    }

    @BeforeEach
    void setUp() {
        git = course("git-ratings");
        java = course("java-ratings");
        awa = account("awa");
        kofi = account("kofi");
    }

    @Test
    @DisplayName("a member's second rating replaces the first")
    void replaces() {
        ratings.save(new CourseRating(git, awa, 2, "Trop rapide", NOW));
        ratings.save(new CourseRating(git, awa, 4, "", NOW.plusSeconds(60)));

        assertThat(ratings.find(git, awa)).contains(new CourseRating(git, awa, 4, "", NOW.plusSeconds(60)));
        assertThat(ratings.find(git, kofi)).isEmpty();
        assertThat(ratings.figures(List.of(git, java))).containsExactly(Map.entry(git, new RatingFigures(4.0, 1)));
        assertThat(ratings.figures(List.of())).isEmpty();
    }

    @Test
    @DisplayName("the team reads the latest first, by course, by stars, or only those with a comment")
    void searches() {
        ratings.save(new CourseRating(git, awa, 5, "Très clair", NOW));
        ratings.save(new CourseRating(git, kofi, 4, "", NOW.plusSeconds(60)));
        ratings.save(new CourseRating(java, awa, 4, "Manque un exercice", NOW.plusSeconds(120)));

        assertThat(ratings.search(new FeedbackSearch(git, null, false), FIRST).items()).extracting(CourseRating::accountId).containsExactly(kofi, awa);
        assertThat(ratings.search(new FeedbackSearch(git, 4, false), FIRST).items()).extracting(CourseRating::accountId).containsExactly(kofi);
        assertThat(ratings.search(new FeedbackSearch(git, null, true), FIRST).items()).extracting(CourseRating::comment).containsExactly("Très clair");
        assertThat(ratings.search(new FeedbackSearch(git, null, false), new PageQuery(1, 1))).satisfies(page -> {
            assertThat(page.total()).isEqualTo(2);
            assertThat(page.items()).extracting(CourseRating::accountId).containsExactly(awa);
        });
        assertThat(ratings.spread(git)).containsOnly(Map.entry(5, 1), Map.entry(4, 1));
        assertThat(ratings.figures(List.of(git))).containsEntry(git, new RatingFigures(4.5, 2));
    }

    @Test
    @DisplayName("every lesson is told with its course")
    void lessonsWithTheirCourse() {
        Long lesson = lessons.save(Lesson.create(git, "stash", "Stash", 0, NOW)).id();

        assertThat(lessons.courseByLesson()).containsEntry(lesson, git);
    }
}
