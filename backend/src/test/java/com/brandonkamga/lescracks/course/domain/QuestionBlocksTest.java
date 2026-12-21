package com.brandonkamga.lescracks.course.domain;

import com.brandonkamga.lescracks.course.domain.model.LessonQuestion;
import com.brandonkamga.lescracks.course.domain.model.QuestionBlocks;
import com.brandonkamga.lescracks.course.domain.model.QuestionBlocks.Split;
import com.brandonkamga.lescracks.course.domain.model.QuestionForm;
import com.brandonkamga.lescracks.course.domain.model.QuestionOption;
import com.brandonkamga.lescracks.shared.exception.BadRequestException;

import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

class QuestionBlocksTest {

    private static final String SINGLE = """
            ## Mettre de côté

            Le stash range le travail en cours.

            :::question stash1
            Que fait `git stash` ?

            ( ) Supprime les modifications
            (x) Les met de côté, sans commit
            ( ) Crée une branche
            > Le travail n’est pas perdu : `git stash pop` le rend.
            :::

            Et ensuite ?""";

    @Test
    @DisplayName("a question leaves the text: only a reference stays, and the question is read in full")
    void splitsOutAQuestion() {
        Split split = QuestionBlocks.split(SINGLE);

        assertThat(split.body()).contains("::question[stash1]").doesNotContain("Supprime").doesNotContain("(x)").contains("Et ensuite ?");
        assertThat(split.questions()).hasSize(1);
        LessonQuestion question = split.questions().get(0);
        assertThat(question.key()).isEqualTo("stash1");
        assertThat(question.form()).isEqualTo(QuestionForm.SINGLE);
        assertThat(question.stem()).isEqualTo("Que fait `git stash` ?");
        assertThat(question.options()).containsExactly(
                new QuestionOption("Supprime les modifications", false),
                new QuestionOption("Les met de côté, sans commit", true),
                new QuestionOption("Crée une branche", false));
        assertThat(question.explanation()).isEqualTo("Le travail n’est pas perdu : `git stash pop` le rend.");
    }

    @Test
    @DisplayName("square marks make a question with several right answers, and the statement may hold code and a list")
    void multiple() {
        Split split = QuestionBlocks.split("""
                :::question m1
                Quelles commandes annulent ?

                ```bash
                :::
                git reset
                ```

                - une liste dans l’énoncé

                [x] `git revert`
                [ ] `git add`
                [x] `git reset`
                > Deux d’entre elles.
                >
                > Et `add` ne défait rien.
                :::""");

        LessonQuestion question = split.questions().get(0);
        assertThat(question.form()).isEqualTo(QuestionForm.MULTIPLE);
        assertThat(question.stem()).contains("```bash").contains(":::\ngit reset").contains("- une liste dans l’énoncé");
        assertThat(question.options()).extracting(QuestionOption::correct).containsExactly(true, false, true);
        assertThat(question.explanation()).isEqualTo("Deux d’entre elles.\n\nEt `add` ne défait rien.");
    }

    @Test
    @DisplayName("joining what was split gives the text back, with its questions in place")
    void roundTrip() {
        Split split = QuestionBlocks.split(SINGLE);

        assertThat(QuestionBlocks.join(split.body(), split.questions())).isEqualTo(SINGLE);
        assertThat(QuestionBlocks.split(QuestionBlocks.join(split.body(), split.questions())).questions()).isEqualTo(split.questions());
    }

    @Test
    @DisplayName("a block shown inside a code fence is text, not a question")
    void fenced() {
        String text = "```\n:::question a\nQ\n(x) a\n( ) b\n> e\n:::\n```";

        assertThat(QuestionBlocks.split(text).questions()).isEmpty();
        assertThat(QuestionBlocks.split(text).body()).isEqualTo(text);
    }

    @Test
    @DisplayName("a reference whose question is gone is dropped when the page is opened")
    void danglingReference() {
        assertThat(QuestionBlocks.join("Avant\n::question[zz]\nAprès", List.of())).isEqualTo("Avant\nAprès");
    }

    @Test
    @DisplayName("a badly written block is refused with the question it concerns")
    void refused() {
        assertThatThrownBy(() -> QuestionBlocks.split(":::question a\nQ ?\n(x) a\n( ) b\n> e"))
                .isInstanceOf(BadRequestException.class).hasMessageContaining("« a »").hasMessageContaining("refermée");
        assertThatThrownBy(() -> QuestionBlocks.split(":::question a\nQ ?\nPas de réponses\n> e\n:::")).hasMessageContaining("pas de réponses");
        assertThatThrownBy(() -> QuestionBlocks.split(":::question a\nQ ?\n(x) a\n[ ] b\n> e\n:::")).hasMessageContaining("mélange");
        assertThatThrownBy(() -> QuestionBlocks.split(":::question a\nQ ?\n(x) a\n( ) b\n:::")).hasMessageContaining("Question « a » : Explique");
        assertThatThrownBy(() -> QuestionBlocks.split(":::question a\nQ ?\n(x) a\n( ) b\n> e\n:::\n:::question a\nR ?\n(x) a\n( ) b\n> e\n:::"))
                .hasMessageContaining("même repère");
    }
}
