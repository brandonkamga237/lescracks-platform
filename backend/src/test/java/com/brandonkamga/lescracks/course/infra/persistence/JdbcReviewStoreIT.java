package com.brandonkamga.lescracks.course.infra.persistence;

import com.brandonkamga.lescracks.account.domain.model.Account;
import com.brandonkamga.lescracks.account.domain.port.AccountStore;
import com.brandonkamga.lescracks.course.domain.model.Course;
import com.brandonkamga.lescracks.course.domain.model.DueRef;
import com.brandonkamga.lescracks.course.domain.model.Lesson;
import com.brandonkamga.lescracks.course.domain.model.LessonKind;
import com.brandonkamga.lescracks.course.domain.model.LessonQuestion;
import com.brandonkamga.lescracks.course.domain.model.QuestionForm;
import com.brandonkamga.lescracks.course.domain.model.QuestionOption;
import com.brandonkamga.lescracks.course.domain.port.CourseStore;
import com.brandonkamga.lescracks.course.domain.port.LessonStore;
import com.brandonkamga.lescracks.course.domain.port.QuestionStore;
import com.brandonkamga.lescracks.course.domain.port.ReviewStore;
import com.brandonkamga.lescracks.support.PostgresIT;
import com.brandonkamga.lescracks.taxonomy.domain.model.Category;
import com.brandonkamga.lescracks.taxonomy.domain.port.CategoryStore;

import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.transaction.annotation.Transactional;

import java.time.Duration;
import java.time.Instant;
import java.util.List;
import java.util.Set;

import static org.assertj.core.api.Assertions.assertThat;

@Transactional
class JdbcReviewStoreIT extends PostgresIT {

    private static final Instant NOW = Instant.parse("2026-12-21T10:00:00Z");

    @Autowired private CourseStore courses;
    @Autowired private LessonStore lessons;
    @Autowired private QuestionStore questions;
    @Autowired private ReviewStore review;
    @Autowired private AccountStore accounts;
    @Autowired private CategoryStore categories;
    @Autowired private JdbcClient jdbc;

    private Long account(String name) {
        return accounts.save(Account.builder().email(name + ".review@example.com").firstName(name).lastName("T").passwordHash("h").build()).getId();
    }

    private Long question(boolean published) {
        Course course = courses.save(Course.builder().slug("c-review-" + published).title("Git").createdAt(NOW).updatedAt(NOW).build());
        Long lesson = lessons.save(Lesson.create(course.getId(), "stash", "Stash", LessonKind.READING, 0, NOW)).id();
        questions.replace(lesson, List.of(LessonQuestion.written("a", 0, QuestionForm.SINGLE, "Q ?",
                List.of(new QuestionOption("Faux", false), new QuestionOption("Vrai", true)), "Parce que.")), NOW);
        if (published) {
            course.edit("Git", "Résumé", "", null, NOW);
            course.file(categories.save(Category.builder().name("IT Rev").slug("it-rev").build()).getId(), Set.of());
            course.publish(1, NOW);
            courses.save(course);
        }
        return questions.list(lesson).get(0).id();
    }

    private int box(Long account, Long question) {
        return jdbc.sql("SELECT box FROM member_questions WHERE account_id = :a AND question_id = :q").param("a", account).param("q", question).query(Integer.class).single();
    }

    @Test
    @DisplayName("a question met in a lesson comes back tomorrow; a right answer there changes nothing, a miss sends it back")
    void lessonAnswers() {
        Long awa = account("awa");
        Long question = question(true);

        review.noteLessonAnswer(awa, question, true, NOW);
        assertThat(review.countDue(awa, NOW)).isZero();
        assertThat(review.countDue(awa, NOW.plus(Duration.ofDays(1)))).isEqualTo(1);

        review.noteReviewAnswer(awa, question, true, NOW.plus(Duration.ofDays(1)));
        assertThat(box(awa, question)).isEqualTo(2);
        review.noteLessonAnswer(awa, question, true, NOW.plus(Duration.ofDays(2)));
        assertThat(box(awa, question)).isEqualTo(2);

        review.noteLessonAnswer(awa, question, false, NOW.plus(Duration.ofDays(2)));
        assertThat(box(awa, question)).isEqualTo(1);
        assertThat(review.countDue(awa, NOW.plus(Duration.ofDays(2)))).isZero();
        assertThat(review.countDue(awa, NOW.plus(Duration.ofDays(3)))).isEqualTo(1);
    }

    @Test
    @DisplayName("each right answer in a review waits longer (3, 7, 21 days, then stays), a miss goes back to one day")
    void reviewAnswers() {
        Long awa = account("awa2");
        Long question = question(true);
        review.noteLessonAnswer(awa, question, true, NOW);

        Instant at = NOW.plus(Duration.ofDays(1));
        for (int expectedBox = 2; expectedBox <= 4; expectedBox++) {
            review.noteReviewAnswer(awa, question, true, at);
            assertThat(box(awa, question)).isEqualTo(expectedBox);
            int days = new int[] {1, 3, 7, 21}[expectedBox - 1];
            assertThat(review.countDue(awa, at.plus(Duration.ofDays(days)).minusSeconds(1))).isZero();
            assertThat(review.countDue(awa, at.plus(Duration.ofDays(days)))).isEqualTo(1);
            at = at.plus(Duration.ofDays(days));
        }
        review.noteReviewAnswer(awa, question, true, at);
        assertThat(box(awa, question)).isEqualTo(4);

        review.noteReviewAnswer(awa, question, false, at);
        assertThat(box(awa, question)).isEqualTo(1);
        assertThat(review.countDue(awa, at.plus(Duration.ofDays(1)))).isEqualTo(1);
    }

    @Test
    @DisplayName("what is due is the member's own, from published courses only, the most overdue first, with where it was met")
    void due() {
        Long awa = account("awa3");
        Long kofi = account("kofi3");
        Long published = question(true);
        Long draft = question(false);
        review.noteLessonAnswer(awa, published, false, NOW);
        review.noteLessonAnswer(awa, draft, false, NOW.minusSeconds(60));
        review.noteLessonAnswer(kofi, published, false, NOW);
        Instant later = NOW.plus(Duration.ofDays(2));

        List<DueRef> due = review.due(awa, later, 10);

        assertThat(due).hasSize(1);
        assertThat(due.get(0)).isEqualTo(new DueRef(published, "c-review-true", "Git", "stash", "Stash", 1));
        assertThat(review.countDue(awa, later)).isEqualTo(1);
        assertThat(review.due(awa, later, 0)).isEmpty();
        assertThat(review.due(awa, NOW, 10)).isEmpty();
    }
}
