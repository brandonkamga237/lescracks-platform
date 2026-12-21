package com.brandonkamga.lescracks.exam.application;

import com.brandonkamga.lescracks.account.application.AccountDirectory;
import com.brandonkamga.lescracks.account.application.AccountSummary;
import com.brandonkamga.lescracks.exam.domain.model.Block;
import com.brandonkamga.lescracks.exam.domain.model.BlockType;
import com.brandonkamga.lescracks.exam.domain.model.ExamContent;
import com.brandonkamga.lescracks.exam.domain.model.ExamRegistration;
import com.brandonkamga.lescracks.exam.domain.model.ExamRules;
import com.brandonkamga.lescracks.exam.domain.model.ExamVariant;
import com.brandonkamga.lescracks.exam.domain.model.Presentation;
import com.brandonkamga.lescracks.exam.domain.model.RegistrationStatus;
import com.brandonkamga.lescracks.exam.domain.model.Step;
import com.brandonkamga.lescracks.mail.domain.ExamAccessEmail;
import com.brandonkamga.lescracks.mail.domain.Mailer;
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
import java.util.Set;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

class ExamAccessServiceTest {

    private static final Instant NOW = Instant.parse("2026-12-21T10:00:00Z");
    private static final Clock CLOCK = Clock.fixed(NOW, ZoneOffset.UTC);

    private final InMemoryExamStore store = new InMemoryExamStore();
    private final InMemoryExamVariantStore variants = new InMemoryExamVariantStore();
    private final InMemoryExamRegistrationStore registrations = new InMemoryExamRegistrationStore();
    private final AccountDirectory accounts = mock(AccountDirectory.class);
    private final Mailer mailer = mock(Mailer.class);
    private final ExamAuthoringService authoring = new ExamAuthoringServiceImpl(store, mock(TaxonomyService.class), CLOCK);
    private final ExamAccessService service = new ExamAccessServiceImpl(store, variants, registrations, accounts, mailer, CLOCK);
    private Long exam;

    private Long signup(Long account) {
        return registrations.save(ExamRegistration.sign(exam, account, NOW.plusSeconds(account))).getId();
    }

    @BeforeEach
    void anOpenExamAndTwoMembers() {
        exam = authoring.create("Linux").exam().getId();
        Block block = new Block("a", BlockType.WRITTEN, "Explique.", 10, List.of(), List.of(), "", "", List.of(), true);
        authoring.save(exam, new ExamDraft("Linux", new Presentation("Résumé", List.of("Trier"), "", "", "", "", ""),
                ExamRules.defaults(), new ExamContent(List.of(new Step("Explorer", 0, List.of(block))))));
        authoring.publish(exam);
        AccountSummary awa = AccountSummary.builder().id(7L).email("awa@example.com").firstName("Awa").lastName("Ngono").build();
        AccountSummary kofi = AccountSummary.builder().id(8L).email("kofi@example.com").firstName("Kofi").lastName("Mensah").build();
        when(accounts.require(7L)).thenReturn(awa);
        when(accounts.require(8L)).thenReturn(kofi);
        when(accounts.findAll(any())).thenReturn(Map.of(7L, awa, 8L, kofi));
    }

    @Test
    @DisplayName("the team reads the signups oldest first, with the name and the address of each member")
    void list() {
        signup(8L);
        signup(7L);

        List<RegistrationLine> lines = service.listRegistrations(exam);

        assertThat(lines).extracting(RegistrationLine::name).containsExactly("Awa Ngono", "Kofi Mensah");
        assertThat(lines.get(0).email()).isEqualTo("awa@example.com");
        assertThat(lines.get(0).registration().getStatus()).isEqualTo(RegistrationStatus.PENDING);
        assertThatThrownBy(() -> service.listRegistrations(99L)).isInstanceOf(NotFoundException.class);
    }

    @Test
    @DisplayName("opening the access keeps a free variant for the candidate and tells them by email")
    void openWithVariants() {
        variants.save(ExamVariant.create(exam, "101", null, 0, Map.of(), NOW));
        variants.save(ExamVariant.create(exam, "102", null, 0, Map.of(), NOW));
        Long awa = signup(7L);
        Long kofi = signup(8L);

        RegistrationLine first = service.openAccess(exam, awa);
        RegistrationLine second = service.openAccess(exam, kofi);

        assertThat(first.registration().getStatus()).isEqualTo(RegistrationStatus.OPEN);
        assertThat(first.variantLabel()).isEqualTo("101");
        assertThat(second.variantLabel()).isEqualTo("102");
        assertThat(registrations.reservedVariants(exam)).hasSize(2);
        verify(mailer).send(new ExamAccessEmail("awa@example.com", "Awa", "Linux", "linux"));
    }

    @Test
    @DisplayName("the access cannot open when every variant is kept, and nothing is sent")
    void noVariantLeft() {
        variants.save(ExamVariant.create(exam, "101", null, 0, Map.of(), NOW));
        service.openAccess(exam, signup(7L));
        Long kofi = signup(8L);

        assertThatThrownBy(() -> service.openAccess(exam, kofi)).isInstanceOf(ConflictException.class).hasMessageContaining("variante");

        assertThat(registrations.findInExam(exam, kofi).orElseThrow().getStatus()).isEqualTo(RegistrationStatus.PENDING);
    }

    @Test
    @DisplayName("an exam without variants opens an access that keeps nothing")
    void openWithoutVariants() {
        RegistrationLine line = service.openAccess(exam, signup(7L));

        assertThat(line.registration().getVariantId()).isNull();
        assertThat(line.variantLabel()).isNull();
    }

    @Test
    @DisplayName("an exam with no published version opens no access")
    void unpublished() {
        Long draft = authoring.create("Brouillon").exam().getId();
        Long id = registrations.save(ExamRegistration.sign(draft, 7L, NOW)).getId();

        assertThatThrownBy(() -> service.openAccess(draft, id)).isInstanceOf(ConflictException.class).hasMessageContaining("Publie");
    }

    @Test
    @DisplayName("a refusal closes the request, sends nothing, and an answered request cannot be answered again")
    void refuse() {
        Long id = signup(7L);

        RegistrationLine refused = service.refuse(exam, id);

        assertThat(refused.registration().getStatus()).isEqualTo(RegistrationStatus.REFUSED);
        verify(mailer, never()).send(any());
        assertThatThrownBy(() -> service.openAccess(exam, id)).isInstanceOf(ConflictException.class);
        assertThatThrownBy(() -> service.refuse(exam, 999L)).isInstanceOf(NotFoundException.class);
    }

    @Test
    @DisplayName("a signup of another exam is not found through this one")
    void otherExam() {
        Long other = authoring.create("Git").exam().getId();
        Long id = registrations.save(ExamRegistration.sign(other, 7L, NOW)).getId();

        assertThatThrownBy(() -> service.refuse(exam, id)).isInstanceOf(NotFoundException.class);
    }
}
