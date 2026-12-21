package com.brandonkamga.lescracks.course.infra.persistence;

import com.brandonkamga.lescracks.account.domain.model.Account;
import com.brandonkamga.lescracks.account.domain.port.AccountStore;
import com.brandonkamga.lescracks.course.domain.model.Course;
import com.brandonkamga.lescracks.course.domain.model.Lesson;
import com.brandonkamga.lescracks.course.domain.model.LessonKind;
import com.brandonkamga.lescracks.course.domain.model.LessonQuestion;
import com.brandonkamga.lescracks.course.domain.model.QuestionForm;
import com.brandonkamga.lescracks.course.domain.model.QuestionOption;
import com.brandonkamga.lescracks.course.domain.port.CourseStore;
import com.brandonkamga.lescracks.course.domain.port.LessonStore;
import com.brandonkamga.lescracks.course.domain.port.QuestionReports;
import com.brandonkamga.lescracks.course.domain.port.QuestionStore;
import com.brandonkamga.lescracks.support.PostgresIT;

import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;

@Transactional
class JdbcQuestionReportsIT extends PostgresIT {

    private static final Instant NOW = Instant.parse("2026-12-21T10:00:00Z");

    @Autowired private CourseStore courses;
    @Autowired private LessonStore lessons;
    @Autowired private QuestionStore questions;
    @Autowired private QuestionReports reports;
    @Autowired private AccountStore accounts;
    @Autowired private JdbcClient jdbc;

    @Test
    @DisplayName("a member reports a question once: a second report replaces the reason")
    void reportsOnce() {
        Long member = accounts.save(Account.builder().email("awa.reports@example.com").firstName("Awa").lastName("T").passwordHash("h").build()).getId();
        Long course = courses.save(Course.builder().slug("git-reports").title("Git").createdAt(NOW).updatedAt(NOW).build()).getId();
        Lesson lesson = lessons.save(Lesson.create(course, "stash", "Stash", LessonKind.READING, 0, NOW));
        questions.replace(lesson.id(), List.of(LessonQuestion.written("a", 0, QuestionForm.SINGLE, "Question ?",
                List.of(new QuestionOption("Faux", false), new QuestionOption("Vrai", true)), "Parce que.")), NOW);
        Long question = questions.list(lesson.id()).get(0).id();

        reports.report(member, question, "Réponse discutable", NOW);
        reports.report(member, question, "Réponse fausse", NOW.plusSeconds(60));

        assertThat(jdbc.sql("SELECT count(*) FROM question_reports WHERE question_id = :q").param("q", question).query(Integer.class).single()).isEqualTo(1);
        assertThat(jdbc.sql("SELECT reason FROM question_reports WHERE question_id = :q").param("q", question).query(String.class).single()).isEqualTo("Réponse fausse");
    }
}
