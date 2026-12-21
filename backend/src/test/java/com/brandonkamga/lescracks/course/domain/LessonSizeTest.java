package com.brandonkamga.lescracks.course.domain;

import com.brandonkamga.lescracks.course.domain.model.LessonSize;

import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import static org.assertj.core.api.Assertions.assertThat;

class LessonSizeTest {

    @Test
    @DisplayName("a lesson is read in at least a minute, then one more for each 1200 characters started")
    void readingMinutes() {
        assertThat(new LessonSize(1L, 0, 0).readingMinutes()).isEqualTo(1);
        assertThat(new LessonSize(1L, 1200, 0).readingMinutes()).isEqualTo(1);
        assertThat(new LessonSize(1L, 1201, 0).readingMinutes()).isEqualTo(2);
        assertThat(new LessonSize(1L, 6000, 3).readingMinutes()).isEqualTo(5);
    }
}
