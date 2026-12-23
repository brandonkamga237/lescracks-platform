package com.brandonkamga.lescracks.exam.infra.persistence;

import com.brandonkamga.lescracks.account.domain.model.Account;
import com.brandonkamga.lescracks.account.domain.port.AccountStore;
import com.brandonkamga.lescracks.exam.domain.model.Exam;
import com.brandonkamga.lescracks.exam.domain.model.ExamAttempt;
import com.brandonkamga.lescracks.exam.domain.model.ExamGrade;
import com.brandonkamga.lescracks.exam.domain.model.ExamRegistration;
import com.brandonkamga.lescracks.exam.domain.model.ExamResult;
import com.brandonkamga.lescracks.exam.domain.model.ExamVariant;
import com.brandonkamga.lescracks.exam.domain.model.ExamVersion;
import com.brandonkamga.lescracks.exam.domain.model.GradeSource;
import com.brandonkamga.lescracks.exam.domain.model.StepResult;
import com.brandonkamga.lescracks.exam.domain.port.ExamAttemptStore;
import com.brandonkamga.lescracks.exam.domain.port.ExamGradeStore;
import com.brandonkamga.lescracks.exam.domain.port.ExamRegistrationStore;
import com.brandonkamga.lescracks.exam.domain.port.ExamResultStore;
import com.brandonkamga.lescracks.exam.domain.port.ExamStore;
import com.brandonkamga.lescracks.exam.domain.port.ExamVariantStore;
import com.brandonkamga.lescracks.support.PostgresIT;

import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.List;
import java.util.Map;

import static org.assertj.core.api.Assertions.assertThat;

@Transactional
class JdbcExamGradingStoresIT extends PostgresIT {

    private static final Instant NOW = Instant.parse("2026-12-21T10:00:00Z");

    @Autowired private ExamGradeStore grades;
    @Autowired private ExamResultStore results;
    @Autowired private ExamAttemptStore attempts;
    @Autowired private ExamRegistrationStore registrations;
    @Autowired private ExamVariantStore variants;
    @Autowired private ExamStore exams;
    @Autowired private AccountStore accounts;

    private ExamAttempt attempt(String slug, Long variant) {
        Exam exam = exams.save(Exam.builder().slug(slug).title("Titre " + slug).createdAt(NOW).updatedAt(NOW).build());
        ExamVersion version = exams.saveVersion(ExamVersion.draft(exam.getId(), 1, NOW));
        Long account = accounts.save(Account.builder().email(slug + ".grading@example.com").firstName("A").lastName("T").passwordHash("h").build()).getId();
        ExamRegistration registration = ExamRegistration.sign(exam.getId(), account, NOW);
        registration.open(variant, NOW);
        return attempts.save(ExamAttempt.start(registrations.save(registration), version, NOW));
    }

    @Test
    @DisplayName("a grade is replaced by the next one for the same question, and several attempts are read at once")
    void grades_() {
        Long attempt = attempt("grades", null).getId();

        grades.save(new ExamGrade(attempt, "b1", 2, GradeSource.SUGGESTED, "", NOW));
        grades.saveAll(List.of(new ExamGrade(attempt, "b2", 5, GradeSource.AUTO, "", NOW), new ExamGrade(attempt, "b3", 0, GradeSource.AUTO, "", NOW)));
        assertThat(grades.gradesOf(List.of(attempt, -1L))).containsOnlyKeys(attempt);
        assertThat(grades.gradesOf(List.of(attempt)).get(attempt)).containsOnlyKeys("b1", "b2", "b3");

        grades.save(new ExamGrade(attempt, "b1", 4, GradeSource.MANUAL, "  bien vu ", NOW.plusSeconds(60)));

        Map<String, ExamGrade> stored = grades.grades(attempt);
        assertThat(stored).containsOnlyKeys("b1", "b2", "b3");
        assertThat(stored.get("b1").points()).isEqualTo(4);
        assertThat(stored.get("b1").source()).isEqualTo(GradeSource.MANUAL);
        assertThat(stored.get("b1").comment()).isEqualTo("bien vu");
        assertThat(grades.gradesOf(List.of())).isEmpty();
    }

    @Test
    @DisplayName("a result round-trips with its steps, and saving again only records the review request")
    void result() {
        Long attempt = attempt("result", null).getId();
        ExamResult published = new ExamResult(attempt, 80, 100, 80, true, false,
                List.of(new StepResult("Explorer", 30, 30, true), new StepResult("Justifier", 50, 70, false)), NOW, null);

        results.save(published);
        results.save(published.askForReview(NOW.plusSeconds(60)));

        ExamResult stored = results.find(attempt).orElseThrow();
        assertThat(stored.percent()).isEqualTo(80);
        assertThat(stored.passed()).isTrue();
        assertThat(stored.steps()).containsExactlyElementsOf(published.steps());
        assertThat(stored.reviewRequestedAt()).isEqualTo(NOW.plusSeconds(60));
        assertThat(results.findAll(List.of(attempt, -1L))).containsOnlyKeys(attempt);
        assertThat(results.findAll(List.of())).isEmpty();
    }

    @Test
    @DisplayName("results worked out again replace the published ones, and nothing else")
    void replaced() {
        Long attempt = attempt("replaced", null).getId();
        ExamResult published = results.save(new ExamResult(attempt, 60, 100, 60, false, false, List.of(new StepResult("Explorer", 60, 100, false)), NOW, null));

        results.replaceAll(List.of(new ExamResult(attempt, 60, 80, 75, true, false, List.of(new StepResult("Explorer", 60, 80, true)), NOW, null)));
        results.replaceAll(List.of());

        ExamResult stored = results.find(attempt).orElseThrow();
        assertThat(stored.percent()).isEqualTo(75);
        assertThat(stored.maxPoints()).isEqualTo(80);
        assertThat(stored.passed()).isTrue();
        assertThat(stored.steps()).containsExactly(new StepResult("Explorer", 60, 80, true));
        assertThat(stored.publishedAt()).isEqualTo(published.publishedAt());
    }

    @Test
    @DisplayName("a withdrawn question is kept for its version only, once")
    void withdrawn() {
        Long version = attempt("withdrawn", null).getVersionId();
        Long other = attempt("withdrawn-other", null).getVersionId();

        exams.withdrawQuestion(version, "b1", NOW);
        exams.withdrawQuestion(version, "b1", NOW);

        assertThat(exams.withdrawnQuestions(version)).containsExactly("b1");
        assertThat(exams.withdrawnQuestions(other)).isEmpty();
    }

    @Test
    @DisplayName("an exam lists its attempts, and a member's used variants are known")
    void attemptsOfAnExam() {
        Exam exam = exams.save(Exam.builder().slug("used").title("T").createdAt(NOW).updatedAt(NOW).build());
        ExamVersion version = exams.saveVersion(ExamVersion.draft(exam.getId(), 1, NOW));
        Long variant = variants.save(ExamVariant.create(exam.getId(), "101", null, 0, Map.of(), NOW)).id();
        Long account = accounts.save(Account.builder().email("used.grading@example.com").firstName("A").lastName("T").passwordHash("h").build()).getId();
        ExamRegistration registration = ExamRegistration.sign(exam.getId(), account, NOW);
        registration.open(variant, NOW);
        attempts.save(ExamAttempt.start(registrations.save(registration), version, NOW));

        assertThat(attempts.listByExam(exam.getId())).hasSize(1);
        assertThat(attempts.usedVariants(exam.getId(), account)).containsExactly(variant);
        assertThat(attempts.usedVariants(exam.getId(), -1L)).isEmpty();
    }
}
