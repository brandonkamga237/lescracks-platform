package com.brandonkamga.lescracks.course.domain;

import com.brandonkamga.lescracks.course.domain.model.LessonQuestion;
import com.brandonkamga.lescracks.course.domain.model.QuestionForm;
import com.brandonkamga.lescracks.course.domain.model.QuestionOption;
import com.brandonkamga.lescracks.shared.exception.BadRequestException;

import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

class LessonQuestionTest {

    private static final List<QuestionOption> TWO = List.of(new QuestionOption("Oui", true), new QuestionOption("Non", false));

    private static LessonQuestion written(QuestionForm form, String stem, List<QuestionOption> options, String explanation) {
        return LessonQuestion.written("q1", 0, form, stem, options, explanation);
    }

    @Test
    @DisplayName("a question is trimmed and keeps its options in the order written")
    void trims() {
        LessonQuestion question = written(QuestionForm.SINGLE, "  Que fait git stash ?  ", List.of(new QuestionOption(" A ", false), new QuestionOption("B", true)), " Parce que. ");

        assertThat(question.stem()).isEqualTo("Que fait git stash ?");
        assertThat(question.options()).extracting(QuestionOption::text).containsExactly("A", "B");
        assertThat(question.explanation()).isEqualTo("Parce que.");
    }

    @Test
    @DisplayName("a question has a key, a statement, an explanation and two to six answers")
    void shape() {
        assertThatThrownBy(() -> LessonQuestion.written("a b", 0, QuestionForm.SINGLE, "?", TWO, "x")).isInstanceOf(BadRequestException.class);
        assertThatThrownBy(() -> written(QuestionForm.SINGLE, " ", TWO, "x")).hasMessage("Écris l’énoncé de la question.");
        assertThatThrownBy(() -> written(QuestionForm.SINGLE, "?", TWO, " ")).hasMessageContaining("Explique");
        assertThatThrownBy(() -> written(QuestionForm.SINGLE, "?", List.of(new QuestionOption("Seule", true)), "x")).hasMessageContaining("de 2 à 6");
        assertThatThrownBy(() -> written(QuestionForm.SINGLE, "?", java.util.Collections.nCopies(7, new QuestionOption("a", false)), "x")).hasMessageContaining("de 2 à 6");
        assertThatThrownBy(() -> written(QuestionForm.SINGLE, "?", List.of(new QuestionOption("", true), new QuestionOption("b", false)), "x")).hasMessage("Chaque réponse a un texte.");
        assertThatThrownBy(() -> written(null, "?", TWO, "x")).isInstanceOf(BadRequestException.class);
    }

    @Test
    @DisplayName("a single-answer question has exactly one right answer, a multiple one at least one")
    void rightAnswers() {
        List<QuestionOption> none = List.of(new QuestionOption("a", false), new QuestionOption("b", false));
        List<QuestionOption> two = List.of(new QuestionOption("a", true), new QuestionOption("b", true));

        assertThatThrownBy(() -> written(QuestionForm.SINGLE, "?", none, "x")).hasMessage("Marque au moins une bonne réponse.");
        assertThatThrownBy(() -> written(QuestionForm.MULTIPLE, "?", none, "x")).hasMessage("Marque au moins une bonne réponse.");
        assertThatThrownBy(() -> written(QuestionForm.SINGLE, "?", two, "x")).hasMessageContaining("unique");
        assertThat(written(QuestionForm.MULTIPLE, "?", two, "x").options()).hasSize(2);
    }
}
