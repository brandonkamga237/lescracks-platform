package com.brandonkamga.lescracks.exam.application;

import com.brandonkamga.lescracks.exam.domain.model.Block;
import com.brandonkamga.lescracks.exam.domain.model.BlockType;
import com.brandonkamga.lescracks.exam.domain.model.ExamContent;
import com.brandonkamga.lescracks.exam.domain.model.ExamRules;
import com.brandonkamga.lescracks.exam.domain.model.Presentation;
import com.brandonkamga.lescracks.exam.domain.model.Step;
import com.brandonkamga.lescracks.exam.domain.model.VersionStatus;
import com.brandonkamga.lescracks.shared.exception.BadRequestException;
import com.brandonkamga.lescracks.shared.exception.ConflictException;
import com.brandonkamga.lescracks.shared.exception.NotFoundException;

import com.brandonkamga.lescracks.taxonomy.application.TaxonomyService;
import com.brandonkamga.lescracks.taxonomy.domain.model.Category;
import com.brandonkamga.lescracks.taxonomy.domain.model.Tag;

import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import java.time.Clock;
import java.time.Instant;
import java.time.ZoneOffset;
import java.util.List;
import java.util.Set;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

class ExamAuthoringServiceTest {

    private final InMemoryExamStore store = new InMemoryExamStore();
    private final TaxonomyService taxonomy = mock(TaxonomyService.class);
    private final ExamAuthoringService service = new ExamAuthoringServiceImpl(store, taxonomy,
            Clock.fixed(Instant.parse("2026-12-17T10:00:00Z"), ZoneOffset.UTC));

    private static ExamDraft complete(String title, String prompt) {
        Block block = new Block("a", BlockType.WRITTEN, prompt, 10, List.of(), List.of(), "", "", List.of(), true);
        return new ExamDraft(title, new Presentation("Résumé", List.of("Trier"), "", "", "", "", ""),
                ExamRules.defaults(), new ExamContent(List.of(new Step("Explorer", 0, List.of(block)))));
    }

    @Test
    @DisplayName("a new exam starts as an empty first draft, at an address drawn from its title")
    void create() {
        ExamDetail first = service.create("Maîtriser Linux !");
        ExamDetail second = service.create("Maîtriser Linux !");
        ExamDetail symbols = service.create("???");

        assertThat(first.exam().getSlug()).isEqualTo("maitriser-linux");
        assertThat(second.exam().getSlug()).isEqualTo("maitriser-linux-2");
        assertThat(symbols.exam().getSlug()).isEqualTo("examen");
        assertThat(first.version().getNumber()).isEqualTo(1);
        assertThat(first.version().getStatus()).isEqualTo(VersionStatus.DRAFT);
        assertThatThrownBy(() -> service.create("  ")).isInstanceOf(BadRequestException.class);
    }

    @Test
    @DisplayName("editing a published exam starts the next version and leaves the published one as it was")
    void editingAfterPublicationStartsAVersion() {
        Long id = service.create("Linux").exam().getId();
        service.save(id, complete("Linux", "Première question"));
        service.publish(id);

        ExamDetail edited = service.save(id, complete("Linux avancé", "Question réécrite"));

        assertThat(edited.version().getNumber()).isEqualTo(2);
        assertThat(edited.publishedNumber()).isEqualTo(1);
        assertThat(service.require(id).exam().getTitle()).isEqualTo("Linux avancé");
        assertThat(service.require(id).version().getNumber()).isEqualTo(2);
        assertThat(store.findLatestPublished(id).orElseThrow().getContent().steps().get(0).blocks().get(0).prompt())
                .isEqualTo("Première question");
    }

    @Test
    @DisplayName("nothing is published when nothing changed since the last publication")
    void nothingToPublish() {
        Long id = service.create("Linux").exam().getId();
        service.save(id, complete("Linux", "Question"));
        service.publish(id);

        assertThatThrownBy(() -> service.publish(id)).isInstanceOf(ConflictException.class);
        assertThat(service.require(id).version().getStatus()).isEqualTo(VersionStatus.PUBLISHED);
    }

    @Test
    @DisplayName("an exam is deleted only while it was never published")
    void delete() {
        Long draftOnly = service.create("Brouillon").exam().getId();
        Long published = service.create("Publié").exam().getId();
        service.save(published, complete("Publié", "Question"));
        service.publish(published);

        service.delete(draftOnly);

        assertThatThrownBy(() -> service.require(draftOnly)).isInstanceOf(NotFoundException.class);
        assertThatThrownBy(() -> service.delete(published)).isInstanceOf(ConflictException.class);
        assertThat(service.list()).hasSize(1);
    }

    @Test
    @DisplayName("filing a published exam stores its theme and tags without starting another version")
    void classify() {
        Long id = service.create("Linux").exam().getId();
        service.save(id, complete("Linux", "Explique."));
        service.publish(id);
        when(taxonomy.requireCategory(7L)).thenReturn(Category.builder().id(7L).name("Système").build());
        when(taxonomy.requireTags(List.of(3L, 4L))).thenReturn(List.of(Tag.builder().id(3L).name("Shell").build(), Tag.builder().id(4L).name("Linux").build()));

        ExamDetail filed = service.classify(id, 7L, List.of(3L, 4L));

        assertThat(filed.exam().getCategoryId()).isEqualTo(7L);
        assertThat(filed.exam().getTagIds()).containsExactlyInAnyOrder(3L, 4L);
        assertThat(filed.version().getStatus()).isEqualTo(VersionStatus.PUBLISHED);
        assertThat(service.require(id).exam().getTagIds()).isEqualTo(Set.of(3L, 4L));
        assertThat(store.findDraft(id)).isEmpty();
    }

    @Test
    @DisplayName("an exam can lose its theme and its tags, and an unknown exam is refused")
    void unfile() {
        Long id = service.create("Linux").exam().getId();
        when(taxonomy.requireTags(List.of())).thenReturn(List.of());

        ExamDetail filed = service.classify(id, null, null);

        assertThat(filed.exam().getCategoryId()).isNull();
        assertThat(filed.exam().getTagIds()).isEmpty();
        assertThatThrownBy(() -> service.classify(99L, null, List.of())).isInstanceOf(NotFoundException.class);
    }

    @Test
    @DisplayName("only a published exam goes offline, and it comes back as it was")
    void retireAndReopen() {
        Long id = service.create("Hors ligne").exam().getId();
        assertThatThrownBy(() -> service.retire(id)).isInstanceOf(ConflictException.class);

        service.save(id, complete("Hors ligne", "Une question"));
        service.publish(id);

        assertThat(service.retire(id).exam().isRetired()).isTrue();
        assertThat(store.findOpenBySlug("hors-ligne")).isEmpty();
        assertThat(store.findPublishedBySlug("hors-ligne")).isPresent();
        assertThat(service.reopen(id).exam().isRetired()).isFalse();
        assertThat(store.findOpenBySlug("hors-ligne")).isPresent();
    }
}
