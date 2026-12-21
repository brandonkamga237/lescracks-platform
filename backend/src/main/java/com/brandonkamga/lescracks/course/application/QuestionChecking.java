package com.brandonkamga.lescracks.course.application;

import com.brandonkamga.lescracks.course.domain.model.LessonQuestion;

import java.util.List;
import java.util.Set;

/** The rule of a try, shared by the lessons and the review: right when the ticked options are exactly the right ones. */
final class QuestionChecking {

    /** From this try on, a reader who still misses is shown the right answer. */
    static final int REVEAL_AT = 2;

    private QuestionChecking() {
    }

    record Checked(AnswerResult result, Set<Integer> ticked) {
    }

    static Checked check(LessonQuestion question, List<Integer> choices, int attempt) {
        Set<Integer> ticked = question.requireChoices(choices);
        Set<Integer> right = question.rightChoices();
        boolean correct = ticked.equals(right);
        boolean revealed = correct || attempt >= REVEAL_AT;
        return new Checked(new AnswerResult(correct, revealed, revealed ? right : null, revealed ? question.explanation() : null), ticked);
    }
}
