package com.brandonkamga.lescracks.exam.domain;

import com.brandonkamga.lescracks.exam.domain.model.Exam;

import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import java.time.Instant;
import java.util.HashSet;
import java.util.Set;

import static org.assertj.core.api.Assertions.assertThat;

class ExamTest {

    private static final Instant NOW = Instant.parse("2026-12-21T10:00:00Z");

    @Test
    @DisplayName("filing an exam sets its theme and tags, copies them, and may leave them empty")
    void classify() {
        Exam exam = Exam.builder().slug("linux").title("Linux").build();
        Set<Long> tags = new HashSet<>(Set.of(1L, 2L));

        exam.classify(7L, tags, NOW);
        tags.add(3L);

        assertThat(exam.getCategoryId()).isEqualTo(7L);
        assertThat(exam.getTagIds()).containsExactlyInAnyOrder(1L, 2L);
        assertThat(exam.getUpdatedAt()).isEqualTo(NOW);

        exam.classify(null, null, NOW);
        assertThat(exam.getCategoryId()).isNull();
        assertThat(exam.getTagIds()).isEmpty();
    }
}
