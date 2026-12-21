package com.brandonkamga.lescracks.course.domain;

import com.brandonkamga.lescracks.course.domain.model.ReviewSchedule;

import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

class ReviewScheduleTest {

    @Test
    @DisplayName("a right answer moves up one box up to the last, a miss goes back to the first")
    void boxes() {
        assertThat(ReviewSchedule.boxAfter(1, true)).isEqualTo(2);
        assertThat(ReviewSchedule.boxAfter(3, true)).isEqualTo(4);
        assertThat(ReviewSchedule.boxAfter(4, true)).isEqualTo(4);
        assertThat(ReviewSchedule.boxAfter(4, false)).isEqualTo(1);
    }

    @Test
    @DisplayName("each box waits longer: 1, 3, 7 then 21 days")
    void waits() {
        assertThat(new int[] {ReviewSchedule.daysIn(1), ReviewSchedule.daysIn(2), ReviewSchedule.daysIn(3), ReviewSchedule.daysIn(4)}).containsExactly(1, 3, 7, 21);
        assertThatThrownBy(() -> ReviewSchedule.daysIn(5)).isInstanceOf(IllegalArgumentException.class);
    }
}
