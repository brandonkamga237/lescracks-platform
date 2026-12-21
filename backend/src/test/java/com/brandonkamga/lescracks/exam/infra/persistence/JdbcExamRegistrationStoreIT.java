package com.brandonkamga.lescracks.exam.infra.persistence;

import com.brandonkamga.lescracks.account.domain.model.Account;
import com.brandonkamga.lescracks.account.domain.port.AccountStore;
import com.brandonkamga.lescracks.exam.domain.model.Exam;
import com.brandonkamga.lescracks.exam.domain.model.ExamRegistration;
import com.brandonkamga.lescracks.exam.domain.model.ExamVariant;
import com.brandonkamga.lescracks.exam.domain.model.RegistrationStatus;
import com.brandonkamga.lescracks.exam.domain.port.ExamRegistrationStore;
import com.brandonkamga.lescracks.exam.domain.port.ExamStore;
import com.brandonkamga.lescracks.exam.domain.port.ExamVariantStore;
import com.brandonkamga.lescracks.support.PostgresIT;

import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.Map;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

@Transactional
class JdbcExamRegistrationStoreIT extends PostgresIT {

    private static final Instant NOW = Instant.parse("2026-12-21T10:00:00Z");

    @Autowired private ExamRegistrationStore registrations;
    @Autowired private ExamStore exams;
    @Autowired private ExamVariantStore variants;
    @Autowired private AccountStore accounts;

    private Long exam(String slug) {
        return exams.save(Exam.builder().slug(slug).title("Titre " + slug).createdAt(NOW).updatedAt(NOW).build()).getId();
    }

    private Long account(String name) {
        return accounts.save(Account.builder().email(name + ".registration@example.com").firstName(name).lastName("T").passwordHash("h").build()).getId();
    }

    private Long variant(Long exam, String label) {
        return variants.save(ExamVariant.create(exam, label, null, 0, Map.of(), NOW)).id();
    }

    @Test
    @DisplayName("a registration round-trips with its status, its variant and its dates")
    void roundTrip() {
        Long git = exam("git-reg");
        Long awa = account("awa");
        Long kept = variant(git, "101");
        ExamRegistration saved = registrations.save(ExamRegistration.sign(git, awa, NOW));

        ExamRegistration waiting = registrations.find(git, awa).orElseThrow();
        assertThat(waiting.getStatus()).isEqualTo(RegistrationStatus.PENDING);
        assertThat(waiting.getVariantId()).isNull();

        waiting.open(kept, NOW.plusSeconds(60));
        registrations.save(waiting);
        ExamRegistration open = registrations.findInExam(git, saved.getId()).orElseThrow();
        assertThat(open.getStatus()).isEqualTo(RegistrationStatus.OPEN);
        assertThat(open.getVariantId()).isEqualTo(kept);
        assertThat(open.getDecidedAt()).isEqualTo(NOW.plusSeconds(60));
        assertThat(registrations.reservedVariants(git)).containsExactly(kept);

        open.withdraw(NOW.plusSeconds(120));
        registrations.save(open);
        assertThat(registrations.reservedVariants(git)).isEmpty();
    }

    @Test
    @DisplayName("a registration is found inside its own exam only")
    void scoped() {
        Long git = exam("git-reg-2");
        Long linux = exam("linux-reg");
        ExamRegistration saved = registrations.save(ExamRegistration.sign(git, account("kofi"), NOW));

        assertThat(registrations.findInExam(linux, saved.getId())).isEmpty();
        assertThat(registrations.find(linux, saved.getAccountId())).isEmpty();
    }

    @Test
    @DisplayName("an exam lists its requests oldest first and a member lists theirs newest first")
    void lists() {
        Long git = exam("git-reg-3");
        Long linux = exam("linux-reg-2");
        Long awa = account("awa2");
        Long kofi = account("kofi2");
        registrations.save(ExamRegistration.sign(git, awa, NOW.plusSeconds(10)));
        registrations.save(ExamRegistration.sign(git, kofi, NOW));
        registrations.save(ExamRegistration.sign(linux, awa, NOW.plusSeconds(20)));

        assertThat(registrations.listByExam(git)).extracting(ExamRegistration::getAccountId).containsExactly(kofi, awa);
        assertThat(registrations.listByAccount(awa)).extracting(ExamRegistration::getExamId).containsExactly(linux, git);
    }

    @Test
    @DisplayName("the database refuses a second signup of the same member")
    void constraints() {
        Long git = exam("git-reg-4");
        Long awa = account("awa3");
        registrations.save(ExamRegistration.sign(git, awa, NOW));
        assertThatThrownBy(() -> registrations.save(ExamRegistration.sign(git, awa, NOW))).isInstanceOf(DataIntegrityViolationException.class);
    }

    @Test
    @DisplayName("a variant belongs to one candidate at a time")
    void oneVariant() {
        Long git = exam("git-reg-5");
        Long awa = account("awa4");
        Long kofi = account("kofi4");
        Long kept = variant(git, "101");
        ExamRegistration first = ExamRegistration.sign(git, awa, NOW);
        first.open(kept, NOW);
        registrations.save(first);
        ExamRegistration second = ExamRegistration.sign(git, kofi, NOW);
        second.open(kept, NOW);

        assertThatThrownBy(() -> registrations.save(second)).isInstanceOf(DataIntegrityViolationException.class);
    }
}
