package com.brandonkamga.lescracks.exam.infra.persistence;

import com.brandonkamga.lescracks.exam.domain.model.Block;
import com.brandonkamga.lescracks.exam.domain.model.BlockType;
import com.brandonkamga.lescracks.exam.domain.model.CodeFile;
import com.brandonkamga.lescracks.exam.domain.model.Exam;
import com.brandonkamga.lescracks.exam.domain.model.ExamContent;
import com.brandonkamga.lescracks.exam.domain.model.ExamRules;
import com.brandonkamga.lescracks.exam.domain.model.ExamSummary;
import com.brandonkamga.lescracks.exam.domain.model.ExamVersion;
import com.brandonkamga.lescracks.exam.domain.model.Presentation;
import com.brandonkamga.lescracks.exam.domain.model.Step;
import com.brandonkamga.lescracks.exam.domain.port.ExamStore;
import com.brandonkamga.lescracks.support.PostgresIT;

import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.tuple;

@Transactional
class JdbcExamStoreIT extends PostgresIT {

    private static final Instant NOW = Instant.parse("2026-12-17T10:00:00Z");

    @Autowired
    private ExamStore exams;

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
}
