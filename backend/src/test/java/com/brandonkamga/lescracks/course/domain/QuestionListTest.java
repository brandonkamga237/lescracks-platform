package com.brandonkamga.lescracks.course.domain;

import com.brandonkamga.lescracks.course.domain.model.LessonQuestion;
import com.brandonkamga.lescracks.course.domain.model.QuestionBlocks;
import com.brandonkamga.lescracks.course.domain.model.QuestionForm;
import com.brandonkamga.lescracks.course.domain.model.QuestionList;
import com.brandonkamga.lescracks.shared.exception.BadRequestException;

import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import java.util.List;
import java.util.Map;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

class QuestionListTest {

    private static final String LIST = """
            Le stash range le travail en cours.

            ? Que fait `git stash` ?
            - Supprime les modifications
            + Les met de côté, sans commit
            - Crée une branche
            > Le travail n’est pas perdu : `git stash pop` le rend.

            Et ensuite ?""";

    private static List<LessonQuestion> read(String blocks) {
        return QuestionBlocks.split(blocks).questions();
    }

    @Test
    @DisplayName("a line « ? » with its answers and its explanation becomes a question, the other lines stay")
    void convertsAQuestion() {
        String blocks = QuestionList.toBlocks(LIST, Map.of());

        assertThat(blocks).startsWith("Le stash range le travail en cours.").endsWith("Et ensuite ?").doesNotContain("\n? ");
        LessonQuestion question = read(blocks).get(0);
        assertThat(question.stem()).isEqualTo("Que fait `git stash` ?");
        assertThat(question.form()).isEqualTo(QuestionForm.SINGLE);
        assertThat(question.options()).extracting("text").containsExactly("Supprime les modifications", "Les met de côté, sans commit", "Crée une branche");
        assertThat(question.options()).extracting("correct").containsExactly(false, true, false);
        assertThat(question.explanation()).isEqualTo("Le travail n’est pas perdu : `git stash pop` le rend.");
    }

    @Test
    @DisplayName("several right answers make a multiple-choice question")
    void severalRightAnswers() {
        String blocks = QuestionList.toBlocks("? Quelles commandes annulent un commit ?\n+ git revert\n+ git reset\n- git add\n> Les deux premières.", Map.of());

        assertThat(read(blocks).get(0).form()).isEqualTo(QuestionForm.MULTIPLE);
    }

    @Test
    @DisplayName("a statement can run over several lines and hold a code fence whose lines are not answers")
    void statementOverSeveralLines() {
        String blocks = QuestionList.toBlocks("""
                ? Que donne ce script ?
                ```
                - not an answer
                + not either
                ```
                - Rien
                + Une erreur
                > Le script échoue.""", Map.of());

        LessonQuestion question = read(blocks).get(0);
        assertThat(question.stem()).contains("- not an answer").contains("+ not either");
        assertThat(question.options()).hasSize(2);
    }

    @Test
    @DisplayName("lines inside a code fence or an existing block are never read as a question")
    void leavesFencesAndBlocksAlone() {
        String text = "```\n? not a question\n- no\n```\n\n:::question keep1\n? inside\n\n(x) a\n( ) b\n> why\n:::";

        assertThat(QuestionList.toBlocks(text, Map.of())).isEqualTo(text);
    }

    @Test
    @DisplayName("a statement already known keeps its key, a new one gets its own, even when it is written twice")
    void keepsKnownKeys() {
        String text = "? Que fait `git stash` ?\n- a\n+ b\n> c\n\n? Que fait `git stash` ?\n- a\n+ b\n> c\n\n? Nouvelle ?\n- a\n+ b\n> c";
        java.util.concurrent.atomic.AtomicInteger count = new java.util.concurrent.atomic.AtomicInteger();

        String blocks = QuestionList.toBlocks(text, Map.of("Que fait `git stash` ?", "known"), () -> "fresh" + count.incrementAndGet());

        assertThat(read(blocks)).extracting(LessonQuestion::key).containsExactly("known", "fresh1", "fresh2");
    }

    @Test
    @DisplayName("a question that breaks a rule is refused with its statement, not accepted halfway")
    void refusesABrokenQuestion() {
        assertThatThrownBy(() -> QuestionList.toBlocks("? Une seule réponse ?\n+ oui\n> parce que", Map.of()))
                .isInstanceOf(BadRequestException.class).hasMessageContaining("Une seule réponse ?").hasMessageContaining("2 à 6");
        assertThatThrownBy(() -> QuestionList.toBlocks("? Sans bonne réponse ?\n- non\n- peut-être\n> parce que", Map.of()))
                .isInstanceOf(BadRequestException.class).hasMessageContaining("bonne réponse");
        assertThatThrownBy(() -> QuestionList.toBlocks("? Sans explication ?\n- non\n+ oui", Map.of()))
                .isInstanceOf(BadRequestException.class).hasMessageContaining("Explique");
    }
}
