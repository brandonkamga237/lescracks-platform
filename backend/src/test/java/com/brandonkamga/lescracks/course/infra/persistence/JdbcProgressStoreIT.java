package com.brandonkamga.lescracks.course.infra.persistence;

import com.brandonkamga.lescracks.account.domain.model.Account;
import com.brandonkamga.lescracks.account.domain.port.AccountStore;
import com.brandonkamga.lescracks.course.domain.model.Course;
import com.brandonkamga.lescracks.course.domain.model.Lesson;
import com.brandonkamga.lescracks.course.domain.model.LessonKind;
import com.brandonkamga.lescracks.course.domain.model.LessonProgress;
import com.brandonkamga.lescracks.course.domain.model.LessonQuestion;
import com.brandonkamga.lescracks.course.domain.model.QuestionAttempt;
import com.brandonkamga.lescracks.course.domain.model.QuestionForm;
import com.brandonkamga.lescracks.course.domain.model.QuestionOption;
import com.brandonkamga.lescracks.course.domain.port.CourseStore;
import com.brandonkamga.lescracks.course.domain.port.LessonStore;
import com.brandonkamga.lescracks.course.domain.port.ProgressStore;
import com.brandonkamga.lescracks.course.domain.port.QuestionStore;
import com.brandonkamga.lescracks.support.PostgresIT;

import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;

@Transactional
class JdbcProgressStoreIT extends PostgresIT {

    private static final Instant NOW = Instant.parse("2026-12-21T10:00:00Z");

    @Autowired private CourseStore courses;
    @Autowired private LessonStore lessons;
    @Autowired private QuestionStore questions;
    @Autowired private ProgressStore progress;
    @Autowired private AccountStore accounts;

    private Long account(String name) {
        return accounts.save(Account.builder().email(name + ".progress@example.com").firstName(name).lastName("T").passwordHash("h").build()).getId();
    }

    private static LessonQuestion question(String key, int position) {
        return LessonQuestion.written(key, position, QuestionForm.SINGLE, "Question " + key + " ?",
                List.of(new QuestionOption("Faux", false), new QuestionOption("Vrai", true)), "Parce que.");
    }

    @Test
    @DisplayName("a lesson is done when each question was once answered right, or, with none, when the member finished it")
    void lessonProgress() {
        Long awa = account("awa");
        Long kofi = account("kofi");
        Long course = courses.save(Course.builder().slug("git-progress").title("Git").createdAt(NOW).updatedAt(NOW).build()).getId();
        Lesson asked = lessons.save(Lesson.create(course, "stash", "Stash", LessonKind.READING, 0, NOW));
        Lesson plain = lessons.save(Lesson.create(course, "intro", "Intro", LessonKind.VIDEO, 1, NOW));
        questions.replace(asked.id(), List.of(question("a", 0), question("b", 1)), NOW);
        List<LessonQuestion> held = questions.list(asked.id());

        assertThat(progress.lessonProgress(awa, List.of(course))).containsExactly(
                new LessonProgress(asked.id(), course, 2, 0, false), new LessonProgress(plain.id(), course, 0, 0, false));

        progress.recordAttempt(new QuestionAttempt(awa, held.get(0).id(), List.of(0), false, NOW));
        progress.recordAttempt(new QuestionAttempt(awa, held.get(0).id(), List.of(1), true, NOW));
        progress.recordAttempt(new QuestionAttempt(awa, held.get(0).id(), List.of(1), true, NOW));
        progress.complete(awa, plain.id(), NOW);
        progress.complete(awa, plain.id(), NOW.plusSeconds(60));

        List<LessonProgress> read = progress.lessonProgress(awa, List.of(course));
        assertThat(read).containsExactly(new LessonProgress(asked.id(), course, 2, 1, false), new LessonProgress(plain.id(), course, 0, 0, true));
        assertThat(read.get(0).done()).isFalse();
        assertThat(read.get(0).started()).isTrue();
        assertThat(read.get(1).done()).isTrue();
        assertThat(progress.solvedQuestions(awa, asked.id())).containsExactly(held.get(0).id());
        assertThat(progress.solvedQuestions(kofi, asked.id())).isEmpty();
        assertThat(progress.lessonProgress(kofi, List.of(course))).extracting(LessonProgress::solved).containsExactly(0, 0);
        assertThat(progress.lessonProgress(awa, List.of())).isEmpty();
    }
}
