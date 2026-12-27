package com.brandonkamga.lescracks.course.infra.persistence;

import com.brandonkamga.lescracks.account.domain.model.Account;
import com.brandonkamga.lescracks.account.domain.port.AccountStore;
import com.brandonkamga.lescracks.course.domain.model.Course;
import com.brandonkamga.lescracks.course.domain.model.Lesson;
import com.brandonkamga.lescracks.course.domain.model.LessonFigures;
import com.brandonkamga.lescracks.course.domain.model.LessonQuestion;
import com.brandonkamga.lescracks.course.domain.model.QuestionAttempt;
import com.brandonkamga.lescracks.course.domain.model.QuestionFigures;
import com.brandonkamga.lescracks.course.domain.model.QuestionForm;
import com.brandonkamga.lescracks.course.domain.model.QuestionOption;
import com.brandonkamga.lescracks.course.domain.port.CourseStore;
import com.brandonkamga.lescracks.course.domain.port.LessonStore;
import com.brandonkamga.lescracks.course.domain.port.ProgressStore;
import com.brandonkamga.lescracks.course.domain.port.QuestionReports;
import com.brandonkamga.lescracks.course.domain.port.QuestionStatistics;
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
class JdbcQuestionStatisticsIT extends PostgresIT {

    private static final Instant NOW = Instant.parse("2026-12-21T10:00:00Z");

    @Autowired private CourseStore courses;
    @Autowired private LessonStore lessons;
    @Autowired private QuestionStore questions;
    @Autowired private ProgressStore progress;
    @Autowired private QuestionReports reports;
    @Autowired private QuestionStatistics statistics;
    @Autowired private AccountStore accounts;

    private Long account(String name) {
        return accounts.save(Account.builder().email(name + ".stats@example.com").firstName(name).lastName("T").passwordHash("h").build()).getId();
    }

    private static LessonQuestion question(String key, int position) {
        return LessonQuestion.written(key, position, QuestionForm.SINGLE, "Question " + key + " ?",
                List.of(new QuestionOption("Faux", false), new QuestionOption("Piège", false), new QuestionOption("Vrai", true)), "Parce que.");
    }

    private void tries(Long member, Long question, int at, boolean correct, int... choices) {
        progress.recordAttempt(new QuestionAttempt(member, question, java.util.Arrays.stream(choices).boxed().toList(), correct, NOW.plusSeconds(at)));
    }

    @Test
    @DisplayName("figures count first tries only, name the wrong option most ticked, and count the reports")
    void questions() {
        Long course = courses.save(Course.builder().slug("git-stats").title("Git").createdAt(NOW).updatedAt(NOW).build()).getId();
        Lesson lesson = lessons.save(Lesson.create(course, "stash", "Stash", 0, NOW));
        questions.replace(lesson.id(), List.of(question("a", 0), question("b", 1), question("c", 2)), NOW);
        List<LessonQuestion> held = questions.list(lesson.id());
        Long a = held.get(0).id();
        Long b = held.get(1).id();
        Long awa = account("awa");
        Long kofi = account("kofi");
        Long lea = account("lea");

        tries(awa, a, 0, false, 1);
        tries(awa, a, 10, true, 2);
        tries(kofi, a, 0, false, 1);
        tries(lea, a, 0, true, 2);
        tries(lea, b, 0, true, 2);
        reports.report(kofi, a, "L'énoncé est ambigu", NOW);
        reports.report(kofi, a, "Toujours ambigu", NOW.plusSeconds(60));
        reports.report(awa, a, "", NOW);

        assertThat(statistics.questions(course)).containsExactly(
                new QuestionFigures(a, 3, 1, 1, 2, 2),
                new QuestionFigures(b, 1, 1, null, 0, 0));
        assertThat(statistics.questions(-1L)).isEmpty();
    }

    @Test
    @DisplayName("a lesson counts who started it and who got to the end, by finishing it or by answering each question right once")
    void lessons() {
        Long course = courses.save(Course.builder().slug("git-stats-lessons").title("Git").createdAt(NOW).updatedAt(NOW).build()).getId();
        Lesson asked = lessons.save(Lesson.create(course, "stash", "Stash", 0, NOW));
        Lesson plain = lessons.save(Lesson.create(course, "intro", "Intro", 1, NOW));
        Lesson unseen = lessons.save(Lesson.create(course, "rebase", "Rebase", 2, NOW));
        questions.replace(asked.id(), List.of(question("a", 0), question("b", 1)), NOW);
        List<LessonQuestion> held = questions.list(asked.id());
        Long awa = account("awa");
        Long kofi = account("kofi");

        tries(awa, held.get(0).id(), 0, true, 2);
        tries(awa, held.get(1).id(), 1, false, 0);
        tries(awa, held.get(1).id(), 2, true, 2);
        tries(kofi, held.get(0).id(), 0, true, 2);
        progress.complete(awa, plain.id(), NOW);

        assertThat(statistics.lessons(course)).containsExactly(
                new LessonFigures(asked.id(), 2, 1),
                new LessonFigures(plain.id(), 1, 1),
                new LessonFigures(unseen.id(), 0, 0));

        assertThat(statistics.reach(course)).isEqualTo(new QuestionStatistics.Reach(2, 0));
        progress.complete(awa, unseen.id(), NOW);
        assertThat(statistics.reach(course)).isEqualTo(new QuestionStatistics.Reach(2, 1));
        assertThat(statistics.reach(-1L)).isEqualTo(new QuestionStatistics.Reach(0, 0));
    }
}
