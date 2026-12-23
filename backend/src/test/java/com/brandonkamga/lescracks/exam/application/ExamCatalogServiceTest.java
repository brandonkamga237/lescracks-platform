package com.brandonkamga.lescracks.exam.application;

import com.brandonkamga.lescracks.exam.domain.model.Block;
import com.brandonkamga.lescracks.exam.domain.model.BlockType;
import com.brandonkamga.lescracks.exam.domain.model.ExamContent;
import com.brandonkamga.lescracks.exam.domain.model.ExamRules;
import com.brandonkamga.lescracks.exam.domain.model.Presentation;
import com.brandonkamga.lescracks.exam.domain.model.Step;
import com.brandonkamga.lescracks.shared.exception.NotFoundException;
import com.brandonkamga.lescracks.shared.paging.PageQuery;
import com.brandonkamga.lescracks.taxonomy.application.TaxonomyService;
import com.brandonkamga.lescracks.taxonomy.domain.model.Category;
import com.brandonkamga.lescracks.taxonomy.domain.model.Tag;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import com.brandonkamga.lescracks.exam.domain.model.AttemptStatus;
import com.brandonkamga.lescracks.exam.domain.model.ExamAttempt;

import java.time.Clock;
import java.time.Instant;
import java.time.ZoneOffset;
import java.util.List;
import java.util.Map;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.anyCollection;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

class ExamCatalogServiceTest {

    private final InMemoryExamStore store = new InMemoryExamStore();
    private final TaxonomyService taxonomy = mock(TaxonomyService.class);
    private final ExamAuthoringService authoring = new ExamAuthoringServiceImpl(store, taxonomy,
            Clock.fixed(Instant.parse("2026-12-21T10:00:00Z"), ZoneOffset.UTC));
    private final InMemoryExamAttemptStore attempts = new InMemoryExamAttemptStore();
    private final ExamCatalogService catalog = new ExamCatalogServiceImpl(store, attempts, taxonomy);

    private Long publishedExam(String title) {
        Long id = authoring.create(title).exam().getId();
        Block block = new Block("a", BlockType.WRITTEN, "Explique.", 10, List.of(), List.of(), "", "", List.of(), true);
        authoring.save(id, new ExamDraft(title, new Presentation("Résumé", List.of("Trier"), "", "", "", "", ""),
                ExamRules.defaults(), new ExamContent(List.of(new Step("Explorer", 0, List.of(block))))));
        authoring.publish(id);
        return id;
    }

    @BeforeEach
    void themesAndTags() {
        when(taxonomy.requireCategory(7L)).thenReturn(Category.builder().id(7L).name("Système").slug("systeme").build());
        when(taxonomy.requireTags(List.of(3L))).thenReturn(List.of(Tag.builder().id(3L).name("Shell").build()));
        when(taxonomy.findCategories(anyCollection())).thenAnswer(call -> ((java.util.Collection<Long>) call.getArgument(0)).contains(7L)
                ? Map.of(7L, Category.builder().id(7L).name("Système").slug("systeme").build()) : Map.of());
        when(taxonomy.findTags(anyCollection())).thenAnswer(call -> ((java.util.Collection<Long>) call.getArgument(0)).contains(3L)
                ? Map.of(3L, Tag.builder().id(3L).name("Shell").build()) : Map.of());
    }

    @Test
    @DisplayName("the list holds the published exams only, with their theme and tag names, and counts per theme and tag")
    void list() {
        Long linux = publishedExam("Linux");
        authoring.classify(linux, 7L, List.of(3L));
        for (long member : new long[] {1, 1, 2}) {
            attempts.save(ExamAttempt.builder().registrationId(member).examId(linux).accountId(member).number((int) (member * 10 + attempts.listByExam(linux).size()))
                    .status(AttemptStatus.SUBMITTED).startedAt(Instant.parse("2026-12-21T10:00:00Z")).deadlineAt(Instant.parse("2026-12-21T13:00:00Z")).build());
        }
        authoring.create("Brouillon");
        publishedExam("Sans thème");

        ExamListing listing = catalog.searchExams(null, null, new PageQuery(0, 10));

        assertThat(listing.exams().total()).isEqualTo(2);
        ExamCard card = listing.exams().items().stream().filter(found -> found.exam().exam().getId().equals(linux)).findFirst().orElseThrow();
        assertThat(card.theme()).isEqualTo("Système");
        assertThat(card.tags()).containsExactly("Shell");
        assertThat(card.participants()).isEqualTo(2);
        assertThat(catalog.requireExam("linux").participants()).isEqualTo(2);
        assertThat(listing.themes()).extracting(ExamListing.Facet::name, ExamListing.Facet::exams).containsExactly(org.assertj.core.groups.Tuple.tuple("Système", 1L));
        assertThat(listing.tags()).extracting(ExamListing.Facet::name).containsExactly("Shell");
    }

    @Test
    @DisplayName("the list is narrowed by theme or by tag")
    void filters() {
        Long linux = publishedExam("Linux");
        authoring.classify(linux, 7L, List.of(3L));
        publishedExam("Sans thème");

        assertThat(catalog.searchExams(7L, null, new PageQuery(0, 10)).exams().items()).hasSize(1);
        assertThat(catalog.searchExams(null, 3L, new PageQuery(0, 10)).exams().items()).hasSize(1);
        assertThat(catalog.searchExams(8L, null, new PageQuery(0, 10)).exams().items()).isEmpty();
    }

    @Test
    @DisplayName("an exam is read by its address once published; a draft or an unknown address is not found")
    void page() {
        Long linux = publishedExam("Linux");
        authoring.create("Brouillon");

        ExamPage page = catalog.requireExam("linux");

        assertThat(page.exam().exam().getId()).isEqualTo(linux);
        assertThat(page.exam().version().getPresentation().summary()).isEqualTo("Résumé");
        assertThatThrownBy(() -> catalog.requireExam("brouillon")).isInstanceOf(NotFoundException.class);
        assertThatThrownBy(() -> catalog.requireExam("absent")).isInstanceOf(NotFoundException.class);
    }
}
