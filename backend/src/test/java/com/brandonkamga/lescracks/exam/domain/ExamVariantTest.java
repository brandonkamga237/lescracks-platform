package com.brandonkamga.lescracks.exam.domain;

import com.brandonkamga.lescracks.exam.domain.model.ExamVariant;
import com.brandonkamga.lescracks.shared.exception.BadRequestException;

import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import java.time.Instant;
import java.util.Map;
import java.util.Set;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

class ExamVariantTest {

    private static ExamVariant variant(String label, Map<String, String> answers) {
        return ExamVariant.create(1L, label, "boutique-101.tar.gz", 96_000, answers, Instant.EPOCH);
    }

    @Test
    @DisplayName("a label comes from a file name: digits, letters, dots and dashes pass, a path does not")
    void label() {
        assertThat(variant(" 101 ", Map.of()).label()).isEqualTo("101");
        assertThat(variant("Boutique-v2.1", Map.of()).label()).isEqualTo("Boutique-v2.1");
        assertThatThrownBy(() -> variant("", Map.of())).isInstanceOf(BadRequestException.class);
        assertThatThrownBy(() -> variant("../101", Map.of())).isInstanceOf(BadRequestException.class);
        assertThatThrownBy(() -> variant("a".repeat(61), Map.of())).isInstanceOf(BadRequestException.class);
    }

    @Test
    @DisplayName("an answer is kept under the key of its question, and neither may be empty or oversized")
    void answers() {
        assertThat(variant("1", Map.of("commit_bug", "a1b2c3d4e5")).answers()).containsEntry("commit_bug", "a1b2c3d4e5");
        assertThatThrownBy(() -> variant("1", Map.of("Commit Bug", "x"))).hasMessageContaining("Commit Bug");
        assertThatThrownBy(() -> variant("1", Map.of("commit_bug", " "))).hasMessageContaining("commit_bug");
        assertThatThrownBy(() -> variant("1", Map.of("commit_bug", "x".repeat(501)))).isInstanceOf(BadRequestException.class);
    }

    @Test
    @DisplayName("what the exam asks and the variant does not answer is named, in order")
    void missing() {
        ExamVariant variant = variant("1", Map.of("arbre_final", "c8caf0384d"));

        assertThat(variant.missing(Set.of("commit_bug", "arbre_final", "commit_perdu"))).containsExactly("commit_bug", "commit_perdu");
    }

    @Test
    @DisplayName("a variant without a file says so")
    void withoutFile() {
        ExamVariant bare = ExamVariant.create(1L, "1", null, 0, Map.of(), Instant.EPOCH);

        assertThat(bare.hasFile()).isFalse();
        assertThat(bare.kept("k").hasFile()).isTrue();
    }
}
