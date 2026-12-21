package com.brandonkamga.lescracks.course.domain.model;

import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import static org.assertj.core.api.Assertions.assertThat;

class QuestionFiguresTest {

    @Test
    @DisplayName("a rate says nothing before enough members tried")
    void waitsForASample() {
        QuestionFigures few = new QuestionFigures(1L, 4, 1, 0, 3, 0);

        assertThat(few.successPercent()).isNull();
        assertThat(few.ambiguous()).isFalse();
    }

    @Test
    @DisplayName("the success rate counts first tries only")
    void rate() {
        assertThat(new QuestionFigures(1L, 8, 6, 1, 2, 0).successPercent()).isEqualTo(75);
    }

    @Test
    @DisplayName("a wrong option ticked by more members than got it right marks the question as ambiguous")
    void ambiguous() {
        assertThat(new QuestionFigures(1L, 10, 3, 2, 5, 0).ambiguous()).isTrue();
        assertThat(new QuestionFigures(1L, 10, 5, 2, 5, 0).ambiguous()).isFalse();
        assertThat(new QuestionFigures(1L, 10, 10, null, 0, 0).ambiguous()).isFalse();
    }

    @Test
    @DisplayName("a lesson never drops below zero")
    void dropped() {
        assertThat(new LessonFigures(1L, 5, 2).dropped()).isEqualTo(3);
        assertThat(new LessonFigures(1L, 2, 5).dropped()).isZero();
    }
}
