package com.brandonkamga.lescracks.exam.application;

import com.brandonkamga.lescracks.account.application.AccountDirectory;
import com.brandonkamga.lescracks.account.application.AccountSummary;
import com.brandonkamga.lescracks.exam.domain.model.Block;
import com.brandonkamga.lescracks.exam.domain.model.BlockType;
import com.brandonkamga.lescracks.exam.domain.model.ExamContent;
import com.brandonkamga.lescracks.exam.domain.model.ExamRules;
import com.brandonkamga.lescracks.exam.domain.model.ExamVariant;
import com.brandonkamga.lescracks.exam.domain.model.Presentation;
import com.brandonkamga.lescracks.exam.domain.model.RegistrationStatus;
import com.brandonkamga.lescracks.exam.domain.model.Step;
import com.brandonkamga.lescracks.shared.exception.BadRequestException;
import com.brandonkamga.lescracks.shared.exception.ConflictException;
import com.brandonkamga.lescracks.shared.exception.NotFoundException;
import com.brandonkamga.lescracks.taxonomy.application.TaxonomyService;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import java.time.Clock;
import java.time.Instant;
import java.time.ZoneOffset;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.Set;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

class ExamRegistrationServiceTest {

    private static final Clock CLOCK = Clock.fixed(Instant.parse("2026-12-21T10:00:00Z"), ZoneOffset.UTC);
    private static final String AWA = "awa@example.com";

    private final InMemoryExamStore store = new InMemoryExamStore();
    private final InMemoryExamVariantStore variants = new InMemoryExamVariantStore();
    private final InMemoryExamRegistrationStore registrations = new InMemoryExamRegistrationStore();
    private final AccountDirectory accounts = mock(AccountDirectory.class);
    private final ExamAuthoringService authoring = new ExamAuthoringServiceImpl(store, mock(TaxonomyService.class), CLOCK);
    private final ExamRegistrationService service = new ExamRegistrationServiceImpl(store, variants, registrations, accounts, CLOCK);

    private Long published(String title) {
        Long id = authoring.create(title).exam().getId();
        Block block = new Block("a", BlockType.WRITTEN, "Explique.", 10, List.of(), List.of(), "", "", List.of(), true);
        authoring.save(id, new ExamDraft(title, new Presentation("Résumé", List.of("Trier"), "", "", "", "", ""),
                ExamRules.defaults(), new ExamContent(List.of(new Step("Explorer", 0, List.of(block))))));
        authoring.publish(id);
        return id;
    }

    @BeforeEach
    void awaIsAMember() {
        when(accounts.find(AWA)).thenReturn(Optional.of(AccountSummary.builder().id(7L).email(AWA).emailVerified(true).build()));
        when(accounts.find("kofi@example.com")).thenReturn(Optional.of(AccountSummary.builder().id(8L).email("kofi@example.com").emailVerified(false).build()));
    }

    @Test
    @DisplayName("a member with a verified address signs up and gets the access at once when the exam has no variants")
    void register() {
        published("Linux");

        RegistrationView view = service.register("linux", AWA);

        assertThat(view.status()).isEqualTo(RegistrationStatus.OPEN);
        assertThat(view.examTitle()).isEqualTo("Linux");
        assertThat(service.findRegistration("linux", AWA)).contains(view);
        assertThat(registrations.listByExam(1L)).hasSize(1);
    }

    @Test
    @DisplayName("each member gets a variant of their own, and the next one waits for the team once none is left")
    void variantsRunOut() {
        Long exam = published("Linux");
        variants.save(ExamVariant.create(exam, "101", null, 0, Map.of(), CLOCK.instant()));
        when(accounts.find("kofi@example.com")).thenReturn(Optional.of(AccountSummary.builder().id(8L).email("kofi@example.com").emailVerified(true).build()));

        assertThat(service.register("linux", AWA).status()).isEqualTo(RegistrationStatus.OPEN);
        assertThat(registrations.reservedVariants(exam)).hasSize(1);
        assertThat(service.register("linux", "kofi@example.com").status()).isEqualTo(RegistrationStatus.PENDING);
        assertThat(registrations.reservedVariants(exam)).hasSize(1);
    }

    @Test
    @DisplayName("a visitor, an administrator or an unverified address cannot sign up")
    void refusals() {
        published("Linux");

        assertThatThrownBy(() -> service.register("linux", null)).isInstanceOf(BadRequestException.class);
        assertThatThrownBy(() -> service.register("linux", "admin@example.com")).isInstanceOf(BadRequestException.class);
        assertThatThrownBy(() -> service.register("linux", "kofi@example.com")).isInstanceOf(BadRequestException.class).hasMessageContaining("e-mail");
        assertThat(registrations.listByExam(1L)).isEmpty();
    }

    @Test
    @DisplayName("an exam that is a draft, or unknown, cannot be signed up for")
    void closedExam() {
        authoring.create("Brouillon");

        assertThatThrownBy(() -> service.register("brouillon", AWA)).isInstanceOf(NotFoundException.class);
        assertThatThrownBy(() -> service.register("absent", AWA)).isInstanceOf(NotFoundException.class);
    }

    @Test
    @DisplayName("signing up twice is refused, and after giving up the member gets an access again")
    void again() {
        published("Linux");
        service.register("linux", AWA);

        assertThatThrownBy(() -> service.register("linux", AWA)).isInstanceOf(ConflictException.class);
        assertThat(service.withdraw("linux", AWA).status()).isEqualTo(RegistrationStatus.WITHDRAWN);
        assertThat(service.register("linux", AWA).status()).isEqualTo(RegistrationStatus.OPEN);
        assertThat(registrations.listByExam(1L)).hasSize(1);
    }

    @Test
    @DisplayName("giving up needs a signup, and a visitor has none to read")
    void withdraw() {
        published("Linux");

        assertThatThrownBy(() -> service.withdraw("linux", AWA)).isInstanceOf(NotFoundException.class);
        assertThat(service.findRegistration("linux", null)).isEmpty();
        assertThat(service.findRegistration("linux", AWA)).isEmpty();
    }

    @Test
    @DisplayName("a member lists their signups newest first, and a visitor has none")
    void mine() {
        published("Linux");
        published("Git");
        service.register("linux", AWA);
        service.register("git", AWA);

        assertThat(service.listMine(AWA)).extracting(RegistrationView::examSlug).containsExactlyInAnyOrder("linux", "git");
        assertThat(service.listMine(null)).isEmpty();
        assertThat(service.listMine("kofi@example.com")).isEmpty();
    }

    @Test
    @DisplayName("an exam taken offline takes no signup, and leaves the list of those who had not started")
    void retired() {
        Long exam = published("Linux");
        service.register("linux", AWA);

        authoring.retire(exam);

        assertThat(service.listMine(AWA)).isEmpty();
        service.withdraw("linux", AWA);
        assertThatThrownBy(() -> service.register("linux", AWA)).isInstanceOf(NotFoundException.class);
    }
}
