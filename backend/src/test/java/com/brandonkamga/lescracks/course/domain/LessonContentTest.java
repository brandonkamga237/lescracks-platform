package com.brandonkamga.lescracks.course.domain;

import com.brandonkamga.lescracks.course.domain.model.LessonContent;
import com.brandonkamga.lescracks.shared.exception.BadRequestException;

import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

class LessonContentTest {

    @Test
    @DisplayName("the content is trimmed and an empty video address means no video")
    void trims() {
        LessonContent content = LessonContent.of(3L, "  ", "  Installer Git  ", "\n  Du texte \n");

        assertThat(content.videoUrl()).isNull();
        assertThat(content.objective()).isEqualTo("Installer Git");
        assertThat(content.body()).isEqualTo("Du texte");
    }

    @Test
    @DisplayName("a video address is a web address, and every field has a limit")
    void limits() {
        assertThat(LessonContent.of(3L, " https://youtu.be/dQw4w9WgXcQ ", "", "").videoUrl()).isEqualTo("https://youtu.be/dQw4w9WgXcQ");
        assertThatThrownBy(() -> LessonContent.of(3L, "javascript:alert(1)", "", "")).isInstanceOf(BadRequestException.class);
        assertThatThrownBy(() -> LessonContent.of(3L, "ftp://example.org/a.mp4", "", "")).isInstanceOf(BadRequestException.class);
        assertThatThrownBy(() -> LessonContent.of(3L, "https://example.org/" + "a".repeat(1000), "", "")).isInstanceOf(BadRequestException.class);
        assertThatThrownBy(() -> LessonContent.of(3L, null, "x".repeat(601), "")).hasMessageContaining("objectif");
        assertThatThrownBy(() -> LessonContent.of(3L, null, "", "x".repeat(100_001))).hasMessageContaining("trop longue");
    }
}
