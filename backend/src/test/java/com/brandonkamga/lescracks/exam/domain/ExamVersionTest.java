package com.brandonkamga.lescracks.exam.domain;

import com.brandonkamga.lescracks.exam.domain.model.Block;
import com.brandonkamga.lescracks.exam.domain.model.BlockType;
import com.brandonkamga.lescracks.exam.domain.model.ExamContent;
import com.brandonkamga.lescracks.exam.domain.model.ExamRules;
import com.brandonkamga.lescracks.exam.domain.model.ExamVersion;
import com.brandonkamga.lescracks.exam.domain.model.Presentation;
import com.brandonkamga.lescracks.exam.domain.model.Step;
import com.brandonkamga.lescracks.exam.domain.model.VersionStatus;
import com.brandonkamga.lescracks.shared.exception.BadRequestException;
import com.brandonkamga.lescracks.shared.exception.ConflictException;

import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import java.time.Instant;
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

class ExamVersionTest {

    private static final Instant NOW = Instant.parse("2026-12-17T10:00:00Z");
    private static final Presentation PRESENTATION = new Presentation("Résumé", List.of("Retrouver des fichiers"), "", "", "", "", "");

    private static Block written(String id, int points) {
        return new Block(id, BlockType.WRITTEN, "Explique.", points, List.of(), List.of(), "", "", List.of(), true);
    }

    private static ExamVersion draftWith(ExamContent content) {
        ExamVersion version = ExamVersion.draft(1L, 1, NOW);
        version.write(PRESENTATION, ExamRules.defaults(), content, NOW);
        return version;
    }

    @Test
    @DisplayName("a complete draft is published and then never changes")
    void completeDraftIsFrozen() {
        ExamContent content = new ExamContent(List.of(new Step("Explorer", 5, List.of(written("a", 10)))));
        ExamVersion version = draftWith(content);

        version.publish(NOW);

        assertThat(version.getStatus()).isEqualTo(VersionStatus.PUBLISHED);
        assertThat(version.getPublishedAt()).isEqualTo(NOW);
        assertThatThrownBy(() -> version.write(PRESENTATION, ExamRules.defaults(), content, NOW))
                .isInstanceOf(ConflictException.class);
    }

    @Test
    @DisplayName("publishing names every missing thing, and leaves the draft as it was")
    void publishingListsProblems() {
        Block quiz = new Block("a", BlockType.QUIZ, "", 0, List.of("seule"), List.of(), "", "", List.of(), false);
        ExamVersion version = draftWith(new ExamContent(List.of(new Step("", 3, List.of(quiz, written("a", 0))))));

        assertThatThrownBy(() -> version.publish(NOW))
                .isInstanceOf(BadRequestException.class)
                .hasMessageContaining("Étape 1 : donne-lui un titre.")
                .hasMessageContaining("le minimum demandé dépasse")
                .hasMessageContaining("Étape 1, bloc 1 : l’énoncé est vide.")
                .hasMessageContaining("il faut au moins deux propositions")
                .hasMessageContaining("indique la ou les bonnes réponses")
                .hasMessageContaining("une question doit porter des points")
                .hasMessageContaining("même identifiant");
        assertThat(version.getStatus()).isEqualTo(VersionStatus.DRAFT);
    }

    @Test
    @DisplayName("distinction cannot sit below the pass mark")
    void distinctionAbovePassMark() {
        ExamVersion version = ExamVersion.draft(1L, 1, NOW);
        version.write(PRESENTATION, new ExamRules(180, 70, 60, 7),
                new ExamContent(List.of(new Step("Explorer", 0, List.of(written("a", 10))))), NOW);

        assertThatThrownBy(() -> version.publish(NOW)).hasMessageContaining("La distinction");
    }
}
