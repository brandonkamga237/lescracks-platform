package com.brandonkamga.lescracks.exam.infra.persistence;

import com.brandonkamga.lescracks.exam.domain.model.Block;
import com.brandonkamga.lescracks.exam.domain.model.BlockType;
import com.brandonkamga.lescracks.exam.domain.model.CodeFile;
import com.brandonkamga.lescracks.exam.domain.model.Exam;
import com.brandonkamga.lescracks.exam.domain.model.ExamContent;
import com.brandonkamga.lescracks.exam.domain.model.ExamRules;
import com.brandonkamga.lescracks.exam.domain.model.ExamSearch;
import com.brandonkamga.lescracks.exam.domain.model.ExamSummary;
import com.brandonkamga.lescracks.exam.domain.model.ExamVersion;
import com.brandonkamga.lescracks.exam.domain.model.Presentation;
import com.brandonkamga.lescracks.exam.domain.model.Step;
import com.brandonkamga.lescracks.exam.domain.port.ExamStore;
import com.brandonkamga.lescracks.exam.domain.model.PublishedExam;
import com.brandonkamga.lescracks.shared.paging.PageQuery;
import com.brandonkamga.lescracks.shared.paging.Paged;
import com.brandonkamga.lescracks.support.PostgresIT;
import com.brandonkamga.lescracks.taxonomy.domain.model.Category;
import com.brandonkamga.lescracks.taxonomy.domain.model.Tag;
import com.brandonkamga.lescracks.taxonomy.domain.port.CategoryStore;
import com.brandonkamga.lescracks.taxonomy.domain.port.TagStore;

import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.List;
import java.util.Set;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.tuple;

@Transactional
class JdbcExamStoreIT extends PostgresIT {

    private static final Instant NOW = Instant.parse("2026-12-17T10:00:00Z");

    @Autowired
    private ExamStore exams;
    @Autowired
    private CategoryStore categories;
    @Autowired
    private TagStore tags;

    private Exam saved(String slug, Instant updatedAt) {
        return exams.save(Exam.builder().slug(slug).title("Titre " + slug).createdAt(NOW).updatedAt(updatedAt).build());
    }

    private static ExamContent content() {
        Block code = new Block("a", BlockType.CODE, "Complète.", 10, List.of(), List.of(), "", "python",
                List.of(new CodeFile("main.py", "print('é')\n")), false);
        Block quiz = new Block("b", BlockType.QUIZ, "Laquelle ?", 5, List.of("oui", "non"), List.of(0), "", "", List.of(), false);
        return new ExamContent(List.of(new Step("Écrire", 8, List.of(code, quiz))));
    }

    @Test
    @DisplayName("an exam and its draft come back exactly as they were written")
    void roundTrip() {
        Exam exam = saved("linux", NOW);
        ExamVersion draft = ExamVersion.draft(exam.getId(), 1, NOW);
        Presentation presentation = new Presentation("Résumé", List.of("Trier"), "Shell", "", "Linux", "ls", "/api/files/cover.jpg");
        draft.write(presentation, new ExamRules(120, 60, 90, 5), content(), NOW);

        exams.saveVersion(draft);

        ExamVersion read = exams.findDraft(exam.getId()).orElseThrow();
        assertThat(read.getPresentation()).isEqualTo(presentation);
        assertThat(read.getRules()).isEqualTo(new ExamRules(120, 60, 90, 5));
        assertThat(read.getContent()).isEqualTo(content());
        assertThat(exams.findById(exam.getId()).orElseThrow().getTitle()).isEqualTo("Titre linux");
        assertThat(exams.slugTaken("linux")).isTrue();
        assertThat(exams.slugTaken("autre")).isFalse();
    }

    @Test
    @DisplayName("publishing updates the version, which is then the latest published and no draft")
    void publishedVersion() {
        Exam exam = saved("linux", NOW);
        ExamVersion draft = ExamVersion.draft(exam.getId(), 1, NOW);
        draft.write(new Presentation("Résumé", List.of("Trier"), "", "", "", "", ""), ExamRules.defaults(), content(), NOW);
        ExamVersion stored = exams.saveVersion(draft);

        stored.publish(NOW);
        exams.saveVersion(stored);

        assertThat(exams.findDraft(exam.getId())).isEmpty();
        assertThat(exams.findLatestPublished(exam.getId()).orElseThrow().getPublishedAt()).isEqualTo(NOW);
        assertThat(exams.findVersion(stored.getId()).orElseThrow().getNumber()).isEqualTo(1);
        assertThat(exams.findVersion(-1L)).isEmpty();
    }

    @Test
    @DisplayName("the list says what is published and what is being written, latest first")
    void list() {
        Exam published = saved("publie", NOW);
        ExamVersion first = ExamVersion.draft(published.getId(), 1, NOW);
        first.write(new Presentation("Résumé", List.of("Trier"), "", "", "", "", ""), ExamRules.defaults(), content(), NOW);
        first.publish(NOW);
        exams.saveVersion(first);
        exams.saveVersion(ExamVersion.draft(published.getId(), 2, NOW));
        Exam empty = saved("vide", NOW.plusSeconds(60));

        assertThat(exams.list()).extracting(ExamSummary::slug, ExamSummary::publishedNumber, ExamSummary::hasDraft)
                .containsExactly(
                        tuple("vide", null, false),
                        tuple("publie", 1, true));

        exams.delete(empty.getId());
        assertThat(exams.findById(empty.getId())).isEmpty();
    }

    @Test
    @DisplayName("an exam keeps its theme and tags, and drops the tags that left")
    void classification() {
        Category theme = categories.save(Category.builder().name("IT Examens").slug("it-examens").build());
        Tag linux = tags.save(Tag.builder().name("IT Linux").build());
        Tag shell = tags.save(Tag.builder().name("IT Shell").build());
        Exam exam = saved("classe", NOW);
        assertThat(exams.findById(exam.getId()).orElseThrow().getCategoryId()).isNull();

        Exam filed = exams.findById(exam.getId()).orElseThrow();
        filed.classify(theme.getId(), Set.of(linux.getId(), shell.getId()), NOW);
        exams.save(filed);
        Exam read = exams.findById(exam.getId()).orElseThrow();
        assertThat(read.getCategoryId()).isEqualTo(theme.getId());
        assertThat(read.getTagIds()).containsExactlyInAnyOrder(linux.getId(), shell.getId());

        read.classify(theme.getId(), Set.of(shell.getId()), NOW);
        exams.save(read);
        assertThat(exams.findById(exam.getId()).orElseThrow().getTagIds()).containsExactly(shell.getId());

        read.classify(null, Set.of(), NOW);
        exams.save(read);
        Exam cleared = exams.findById(exam.getId()).orElseThrow();
        assertThat(cleared.getCategoryId()).isNull();
        assertThat(cleared.getTagIds()).isEmpty();
    }

    private Exam published(String slug, Instant at, Long category, Set<Long> tagIds, int versions) {
        Exam exam = saved(slug, at);
        exam.classify(category, tagIds, at);
        exams.save(exam);
        for (int number = 1; number <= versions; number++) {
            ExamVersion version = ExamVersion.draft(exam.getId(), number, at);
            version.write(new Presentation("Résumé v" + number, List.of("Trier"), "", "", "", "", ""), new ExamRules(120, 60, 90, 5), content(), at);
            version.publish(at.plusSeconds(number));
            exams.saveVersion(version);
        }
        return exam;
    }

    @Test
    @DisplayName("only exams with a published version are listed, each with its latest version, narrowed by theme and tag")
    void searchPublished() {
        Category system = categories.save(Category.builder().name("IT Système").slug("it-systeme").build());
        Category web = categories.save(Category.builder().name("IT Web").slug("it-web").build());
        Tag linux = tags.save(Tag.builder().name("IT Linux 2").build());
        Tag react = tags.save(Tag.builder().name("IT React").build());
        Exam older = published("a-linux", NOW, system.getId(), Set.of(linux.getId()), 2);
        Exam newer = published("b-react", NOW.plusSeconds(3600), web.getId(), Set.of(react.getId()), 1);
        Exam draftOnly = saved("c-brouillon", NOW);
        exams.saveVersion(ExamVersion.draft(draftOnly.getId(), 1, NOW));

        Paged<PublishedExam> all = exams.searchPublished(new ExamSearch(null, null), new PageQuery(0, 10));
        assertThat(all.total()).isEqualTo(2);
        assertThat(all.items()).extracting(found -> found.exam().getSlug()).containsExactly("b-react", "a-linux");
        assertThat(all.items().get(1).version().getNumber()).isEqualTo(2);
        assertThat(all.items().get(1).version().getPresentation().summary()).isEqualTo("Résumé v2");
        assertThat(all.items().get(1).exam().getTagIds()).containsExactly(linux.getId());

        assertThat(exams.searchPublished(new ExamSearch(system.getId(), null), new PageQuery(0, 10)).items())
                .extracting(found -> found.exam().getId()).containsExactly(older.getId());
        assertThat(exams.searchPublished(new ExamSearch(null, react.getId()), new PageQuery(0, 10)).items())
                .extracting(found -> found.exam().getId()).containsExactly(newer.getId());
        assertThat(exams.searchPublished(new ExamSearch(null, null), new PageQuery(1, 1)).items())
                .extracting(found -> found.exam().getSlug()).containsExactly("a-linux");
        assertThat(exams.countPublishedByCategory()).containsEntry(system.getId(), 1L).containsEntry(web.getId(), 1L);
        assertThat(exams.countPublishedByTag()).containsEntry(linux.getId(), 1L).containsEntry(react.getId(), 1L);
    }

    @Test
    @DisplayName("an exam is found by its address once it has a published version, with its latest one")
    void findPublishedBySlug() {
        published("e-publie", NOW, null, Set.of(), 3);
        Exam draftOnly = saved("f-brouillon", NOW);
        exams.saveVersion(ExamVersion.draft(draftOnly.getId(), 1, NOW));

        assertThat(exams.findPublishedBySlug("e-publie").orElseThrow().version().getNumber()).isEqualTo(3);
        assertThat(exams.findPublishedBySlug("f-brouillon")).isEmpty();
        assertThat(exams.findPublishedBySlug("absent")).isEmpty();
    }

    @Test
    @DisplayName("several exams are read at once by id, unknown ids being absent")
    void findAll() {
        Exam first = saved("tous-1", NOW);
        Exam second = saved("tous-2", NOW);

        assertThat(exams.findAll(List.of(first.getId(), second.getId(), 999_999L))).containsOnlyKeys(first.getId(), second.getId());
        assertThat(exams.findAll(List.of())).isEmpty();
    }

    @Test
    @DisplayName("an exam taken offline leaves the public list and counts, and stays reachable by its candidates")
    void retired() {
        Exam exam = saved("hors-ligne", NOW);
        ExamVersion version = ExamVersion.draft(exam.getId(), 1, NOW);
        version.write(new Presentation("Résumé", List.of("Trier"), "", "", "", "", ""), ExamRules.defaults(), content(), NOW);
        version.publish(NOW);
        exams.saveVersion(version);
        assertThat(exams.findOpenBySlug("hors-ligne")).isPresent();

        exam.retire(NOW.plusSeconds(60));
        exams.save(exam);

        assertThat(exams.findById(exam.getId()).orElseThrow().getRetiredAt()).isEqualTo(NOW.plusSeconds(60));
        assertThat(exams.findOpenBySlug("hors-ligne")).isEmpty();
        assertThat(exams.findPublishedBySlug("hors-ligne")).isPresent();
        assertThat(exams.searchPublished(new ExamSearch(null, null), new PageQuery(0, 100)).items()).noneMatch(open -> open.exam().getId().equals(exam.getId()));
        assertThat(exams.countPublishedByCategory()).isNotNull();
        assertThat(exams.countPublishedByTag()).isNotNull();
        assertThat(exams.list()).filteredOn(line -> line.id().equals(exam.getId())).allMatch(ExamSummary::retired);
    }
}
