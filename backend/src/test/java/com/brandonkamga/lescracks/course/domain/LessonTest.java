package com.brandonkamga.lescracks.course.domain;

import com.brandonkamga.lescracks.course.domain.model.Lesson;
import com.brandonkamga.lescracks.shared.exception.BadRequestException;

import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import java.time.Instant;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

class LessonTest {

    private static final Instant NOW = Instant.parse("2026-12-21T10:00:00Z");
    private static final Instant LATER = Instant.parse("2026-12-22T10:00:00Z");

    @Test
    @DisplayName("a lesson needs a title; its address stays when it is renamed")
    void rules() {
        Lesson lesson = Lesson.create(1L, "mettre-de-cote", "  Mettre de côté ", 0, NOW);

        Lesson renamed = lesson.edited("Ranger ses modifications", LATER);

        assertThat(lesson.title()).isEqualTo("Mettre de côté");
        assertThat(renamed.slug()).isEqualTo("mettre-de-cote");
        assertThat(renamed.title()).isEqualTo("Ranger ses modifications");
        assertThat(renamed.createdAt()).isEqualTo(NOW);
        assertThat(renamed.updatedAt()).isEqualTo(LATER);
        assertThatThrownBy(() -> Lesson.create(1L, "a", " ", 0, NOW)).hasMessage("Donne un titre à la leçon.");
        assertThatThrownBy(() -> Lesson.create(1L, "a", "x".repeat(161), 0, NOW)).isInstanceOf(BadRequestException.class);
    }

    @Test
    @DisplayName("moving a lesson changes its position and nothing else")
    void at() {
        Lesson lesson = Lesson.create(1L, "a", "Titre", 0, NOW);

        assertThat(lesson.at(4)).isEqualTo(new Lesson(null, 1L, "a", 4, "Titre", NOW, NOW));
    }
}
