package com.brandonkamga.lescracks.exam.domain;

import com.brandonkamga.lescracks.exam.domain.model.Block;
import com.brandonkamga.lescracks.exam.domain.model.BlockType;
import com.brandonkamga.lescracks.exam.domain.model.ExamContent;
import com.brandonkamga.lescracks.exam.domain.model.ExamRules;
import com.brandonkamga.lescracks.exam.domain.model.ExamVersion;
import com.brandonkamga.lescracks.exam.domain.model.Presentation;
import com.brandonkamga.lescracks.exam.domain.model.Step;

import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import java.time.Instant;
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

class ExamContentTest {

    private static Block block(String id, BlockType type, int points) {
        return new Block(id, type, "Énoncé", points, List.of(), List.of(), "", "", List.of(), false);
    }

    @Test
    @DisplayName("points add up by step and for the whole exam")
    void pointsAddUp() {
        Step first = new Step("Explorer", 0, List.of(block("a", BlockType.WRITTEN, 5), block("b", BlockType.CODE, 10)));
        Step second = new Step("Analyser", 0, List.of(block("c", BlockType.LINK, 20)));

        assertThat(first.points()).isEqualTo(15);
        assertThat(new ExamContent(List.of(first, second)).totalPoints()).isEqualTo(35);
    }

    @Test
    @DisplayName("the answer keys are those of the short answers, each once and in order, and a file block asks for a file")
    void variantNeeds() {
        Block bug = new Block("a", BlockType.SHORT, "Quel commit ?", 5, List.of(), List.of(), "commit_bug", "", List.of(), false);
        Block again = new Block("b", BlockType.SHORT, "Et pourquoi ?", 5, List.of(), List.of(), "commit_bug", "", List.of(), false);
        Block tree = new Block("c", BlockType.SHORT, "Quel arbre ?", 5, List.of(), List.of(), "arbre_final", "", List.of(), false);
        ExamContent withFile = new ExamContent(List.of(new Step("Réparer", 0, List.of(block("f", BlockType.FILE, 0), bug, again, tree))));
        ExamContent withoutFile = new ExamContent(List.of(new Step("Écrire", 0, List.of(block("w", BlockType.WRITTEN, 5)))));

        assertThat(withFile.answerKeys()).containsExactly("arbre_final", "commit_bug");
        assertThat(withFile.needsFile()).isTrue();
        assertThat(withoutFile.answerKeys()).isEmpty();
        assertThat(withoutFile.needsFile()).isFalse();
    }

    @Test
    @DisplayName("a code to inspect keeps its blank lines, a quiz cannot offer a blank choice")
    void blankLines() {
        List<String> lines = List.of("FROM python:latest", "", "COPY . .");
        Block spot = new Block("a", BlockType.SPOT, "Cherche.", 5, lines, List.of(0), "", "", List.of(), false);
        Block quiz = new Block("b", BlockType.QUIZ, "Choisis.", 5, lines, List.of(0), "", "", List.of(), false);

        assertThat(new ExamContent(List.of(new Step("Lire", 0, List.of(spot)))).totalPoints()).isEqualTo(5);
        ExamVersion version = ExamVersion.draft(1L, 1, Instant.EPOCH);
        version.write(new Presentation("Résumé", List.of("Lire"), "", "", "", "", ""), ExamRules.defaults(),
                new ExamContent(List.of(new Step("Lire", 0, List.of(spot, quiz)))), Instant.EPOCH);
        assertThatThrownBy(() -> version.publish(Instant.EPOCH))
                .hasMessage("Étape 1, bloc 2 : une proposition est vide.");
    }

    @Test
    @DisplayName("only what the candidate clicks is graded without a grader")
    void typedAnswersAreSeenByAGrader() {
        assertThat(BlockType.QUIZ.grading().name()).isEqualTo("AUTOMATIC");
        assertThat(BlockType.SPOT.grading().name()).isEqualTo("AUTOMATIC");
        assertThat(BlockType.ORDER.grading().name()).isEqualTo("AUTOMATIC");
        assertThat(BlockType.SHORT.grading().name()).isEqualTo("SUGGESTED");
        assertThat(BlockType.WRITTEN.grading().name()).isEqualTo("MANUAL");
        assertThat(BlockType.CODE.grading().name()).isEqualTo("MANUAL");
    }
}
