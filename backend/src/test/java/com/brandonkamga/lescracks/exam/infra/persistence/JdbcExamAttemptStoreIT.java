package com.brandonkamga.lescracks.exam.infra.persistence;

import com.brandonkamga.lescracks.account.domain.model.Account;
import com.brandonkamga.lescracks.account.domain.port.AccountStore;
import com.brandonkamga.lescracks.exam.domain.model.AttemptStatus;
import com.brandonkamga.lescracks.exam.domain.model.Exam;
import com.brandonkamga.lescracks.exam.domain.model.ExamAttempt;
import com.brandonkamga.lescracks.exam.domain.model.ExamRegistration;
import com.brandonkamga.lescracks.exam.domain.model.ExamVersion;
import com.brandonkamga.lescracks.exam.domain.model.SignalKind;
import com.brandonkamga.lescracks.exam.domain.port.ExamAttemptStore;
import com.brandonkamga.lescracks.exam.domain.port.ExamRegistrationStore;
import com.brandonkamga.lescracks.exam.domain.port.ExamStore;
import com.brandonkamga.lescracks.support.PostgresIT;

import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

@Transactional
class JdbcExamAttemptStoreIT extends PostgresIT {

    private static final Instant NOW = Instant.parse("2026-12-21T10:00:00Z");

    @Autowired private ExamAttemptStore attempts;
    @Autowired private ExamRegistrationStore registrations;
    @Autowired private ExamStore exams;
    @Autowired private AccountStore accounts;

    private ExamAttempt started(String slug) {
        Exam exam = exams.save(Exam.builder().slug(slug).title("Titre " + slug).createdAt(NOW).updatedAt(NOW).build());
        ExamVersion version = exams.saveVersion(ExamVersion.draft(exam.getId(), 1, NOW));
        Long account = accounts.save(Account.builder().email(slug + ".attempt@example.com").firstName("A").lastName("T").passwordHash("h").build()).getId();
        ExamRegistration registration = ExamRegistration.sign(exam.getId(), account, NOW);
        registration.open(null, NOW);
        registration = registrations.save(registration);
        return attempts.save(ExamAttempt.start(registration, version, NOW));
    }

    @Test
    @DisplayName("an attempt round-trips with its deadline, then keeps what the candidate declared on sending it")
    void roundTrip() {
        ExamAttempt saved = started("attempt-round-trip");

        ExamAttempt found = attempts.findByRegistration(saved.getRegistrationId()).orElseThrow();
        assertThat(found.getStatus()).isEqualTo(AttemptStatus.IN_PROGRESS);
        assertThat(found.getDeadlineAt()).isEqualTo(saved.getDeadlineAt());
        assertThat(found.getSubmittedAt()).isNull();
        assertThat(found.getAiUsed()).isNull();

        found.submit(true, "pour un script", NOW.plusSeconds(60));
        attempts.save(found);

        ExamAttempt sent = attempts.findByRegistration(saved.getRegistrationId()).orElseThrow();
        assertThat(sent.getStatus()).isEqualTo(AttemptStatus.SUBMITTED);
        assertThat(sent.getSubmittedOnTime()).isTrue();
        assertThat(sent.getAiUsed()).isTrue();
        assertThat(sent.getAiNote()).isEqualTo("pour un script");
    }

    @Test
    @DisplayName("participants are counted per exam, once per member, and a cancelled attempt does not count")
    void participants() {
        ExamAttempt first = started("attempt-participants");
        ExamAttempt other = started("attempt-participants-other");
        attempts.save(other.toBuilder().status(AttemptStatus.CANCELLED).build());

        assertThat(attempts.countParticipants(java.util.List.of(first.getExamId(), other.getExamId()))).containsOnly(java.util.Map.entry(first.getExamId(), 1L));
        assertThat(attempts.countParticipants(java.util.List.of())).isEmpty();
    }

    @Test
    @DisplayName("the admin list counts the access given, and the copies sent that wait for a grader")
    void activity() {
        ExamAttempt attempt = started("attempt-activity");
        java.util.function.Supplier<com.brandonkamga.lescracks.exam.domain.model.ExamActivity> activity = () -> exams.list().stream()
                .filter(line -> line.id().equals(attempt.getExamId())).findFirst().orElseThrow().activity();

        assertThat(activity.get().open()).isEqualTo(1);
        assertThat(activity.get().toGrade()).isZero();

        ExamAttempt sent = attempts.find(attempt.getId()).orElseThrow();
        sent.submit(false, null, NOW.plusSeconds(60));
        attempts.save(sent);

        assertThat(activity.get().toGrade()).isEqualTo(1);
        assertThat(activity.get().passed()).isZero();
        assertThat(activity.get().variants()).isZero();
    }

    @Test
    @DisplayName("a registration has one attempt per number")
    void once() {
        ExamAttempt first = started("attempt-once");

        assertThatThrownBy(() -> attempts.save(first.toBuilder().id(null).build())).isInstanceOf(DataIntegrityViolationException.class);
    }

    @Test
    @DisplayName("the last answer saved for a block wins, and a deleted answer disappears")
    void answers() {
        Long attempt = started("attempt-answers").getId();

        attempts.saveAnswer(attempt, "b1", "[0]", NOW);
        attempts.saveAnswer(attempt, "b1", "[1]", NOW.plusSeconds(5));
        attempts.saveAnswer(attempt, "b2", "\"ls -la\"", NOW);
        attempts.saveAnswer(attempt, "b3", "{\"key\":\"k\"}", NOW);
        attempts.deleteAnswer(attempt, "b3");

        assertThat(attempts.answers(attempt)).containsOnlyKeys("b1", "b2").containsEntry("b1", "[1]");
    }

    @Test
    @DisplayName("the files deposited for an exam are found, and a code file named key is not taken for one")
    void depositKeys() {
        ExamAttempt attempt = started("attempt-deposits");
        ExamAttempt other = started("attempt-deposits-other");
        attempts.saveAnswer(attempt.getId(), "d1", "{\"key\":\"abc.zip\",\"name\":\"rendu.zip\",\"size\":12}", NOW);
        attempts.saveAnswer(attempt.getId(), "c1", "{\"key\":\"print(1)\",\"size\":\"print(2)\"}", NOW);
        attempts.saveAnswer(attempt.getId(), "w1", "\"du texte\"", NOW);
        attempts.saveAnswer(other.getId(), "d1", "{\"key\":\"other.zip\",\"name\":\"o.zip\",\"size\":3}", NOW);

        assertThat(attempts.depositKeys(attempt.getExamId())).containsExactly("abc.zip");
    }

    @Test
    @DisplayName("deleting an exam someone sat takes its versions, registrations and copies along")
    void deletedWithItsExam() {
        ExamAttempt attempt = started("attempt-deleted");
        attempts.saveAnswer(attempt.getId(), "b1", "[0]", NOW);

        exams.delete(attempt.getExamId());

        assertThat(attempts.find(attempt.getId())).isEmpty();
        assertThat(attempts.answers(attempt.getId())).isEmpty();
        assertThat(exams.findVersion(attempt.getVersionId())).isEmpty();
    }

    @Test
    @DisplayName("signals are counted by kind")
    void signals() {
        Long attempt = started("attempt-signals").getId();

        attempts.addSignal(attempt, SignalKind.TAB_LEFT, NOW);
        attempts.addSignal(attempt, SignalKind.TAB_LEFT, NOW.plusSeconds(9));
        attempts.addSignal(attempt, SignalKind.PASTE_REFUSED, NOW);

        assertThat(attempts.signalCounts(attempt)).containsEntry(SignalKind.TAB_LEFT, 2L).containsEntry(SignalKind.PASTE_REFUSED, 1L);
    }

    @Test
    @DisplayName("only the open attempts past a limit are found")
    void overdue() {
        ExamAttempt late = started("attempt-late");
        ExamAttempt sent = started("attempt-sent");
        sent.submit(false, null, NOW.plusSeconds(10));
        attempts.save(sent);

        Instant afterBoth = NOW.plusSeconds(24 * 3600);
        assertThat(attempts.findOpenWithDeadlineBefore(afterBoth)).extracting(ExamAttempt::getId).contains(late.getId()).doesNotContain(sent.getId());
        assertThat(attempts.findOpenWithDeadlineBefore(NOW.plusSeconds(60))).extracting(ExamAttempt::getId).doesNotContain(late.getId());
    }
}
