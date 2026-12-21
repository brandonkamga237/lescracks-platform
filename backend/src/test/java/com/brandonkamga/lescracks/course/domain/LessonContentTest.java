package com.brandonkamga.lescracks.course.domain;

import com.brandonkamga.lescracks.course.domain.model.LessonContent;
import com.brandonkamga.lescracks.shared.exception.BadRequestException;

import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

class LessonContentTest {

    @Test
    @DisplayName("the content is trimmed")
    void trims() {
        LessonContent content = LessonContent.of(3L, "  Installer Git  ", "\n  Du texte \n");

        assertThat(content.objective()).isEqualTo("Installer Git");
        assertThat(content.body()).isEqualTo("Du texte");
    }

    @Test
    @DisplayName("every field has a limit")
    void limits() {
        assertThatThrownBy(() -> LessonContent.of(3L, "x".repeat(601), "")).hasMessageContaining("objectif");
        assertThatThrownBy(() -> LessonContent.of(3L, "", "x".repeat(100_001))).hasMessageContaining("trop longue");
    }
}
