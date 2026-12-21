package com.brandonkamga.lescracks.exam.domain;

import com.brandonkamga.lescracks.exam.domain.model.Block;
import com.brandonkamga.lescracks.exam.domain.model.BlockType;
import com.brandonkamga.lescracks.exam.domain.model.ExamContent;
import com.brandonkamga.lescracks.exam.domain.model.ExamGrade;
import com.brandonkamga.lescracks.exam.domain.model.ExamResult;
import com.brandonkamga.lescracks.exam.domain.model.ExamRules;
import com.brandonkamga.lescracks.exam.domain.model.ExamVersion;
import com.brandonkamga.lescracks.exam.domain.model.GradeSource;
import com.brandonkamga.lescracks.exam.domain.model.Step;
import com.brandonkamga.lescracks.shared.exception.ConflictException;

import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import java.time.Instant;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

class ExamResultTest {

    private static final Instant NOW = Instant.parse("2026-12-21T10:00:00Z");

    private static Block block(String id, int points) {
        return new Block(id, BlockType.WRITTEN, "Énoncé", points, List.of(), List.of(), "", "", List.of(), false);
    }

    /** Two steps worth 50 points each; the second asks 20 at least. */
    private static ExamVersion version() {
        Step explore = new Step("Explorer", 0, List.of(block("a", 30), block("b", 20)));
        Step justify = new Step("Justifier", 20, List.of(block("c", 50)));
        return ExamVersion.builder().rules(new ExamRules(180, 70, 85, 7)).content(new ExamContent(List.of(explore, justify))).build();
    }

    private static Map<String, ExamGrade> grades(int a, int b, int c) {
        Map<String, ExamGrade> grades = new HashMap<>();
        grades.put("a", new ExamGrade(1L, "a", a, GradeSource.MANUAL, "", NOW));
        grades.put("b", new ExamGrade(1L, "b", b, GradeSource.MANUAL, "", NOW));
        grades.put("c", new ExamGrade(1L, "c", c, GradeSource.MANUAL, "", NOW));
        return grades;
    }

    @Test
    @DisplayName("the result adds the points, passes at the mark and tells which steps are acquired")
    void passed() {
        ExamResult result = ExamResult.publish(1L, version(), grades(30, 20, 30), NOW);

        assertThat(result.points()).isEqualTo(80);
        assertThat(result.percent()).isEqualTo(80);
        assertThat(result.passed()).isTrue();
        assertThat(result.distinction()).isFalse();
        assertThat(result.steps()).extracting("acquired").containsExactly(true, false);
    }

    @Test
    @DisplayName("a high score with a step under its minimum does not pass")
    void minimum() {
        ExamVersion lenient = version();
        lenient.setRules(new ExamRules(180, 50, 85, 7));

        ExamResult result = ExamResult.publish(1L, lenient, grades(30, 20, 19), NOW);

        assertThat(result.percent()).isEqualTo(69);
        assertThat(result.passed()).isFalse();
        assertThat(ExamResult.publish(1L, lenient, grades(30, 20, 20), NOW).passed()).isTrue();
    }

    @Test
    @DisplayName("a distinction needs a pass and the distinction mark")
    void distinction() {
        assertThat(ExamResult.publish(1L, version(), grades(30, 20, 40), NOW).distinction()).isTrue();
        assertThat(ExamResult.publish(1L, version(), grades(30, 20, 30), NOW).distinction()).isFalse();
    }

    @Test
    @DisplayName("nothing is published while a question lacks a grade or a proposal awaits confirmation")
    void pending() {
        Map<String, ExamGrade> grades = grades(30, 20, 40);
        grades.remove("b");
        assertThat(ExamResult.pending(version(), grades)).containsExactly("b");
        assertThatThrownBy(() -> ExamResult.publish(1L, version(), grades, NOW)).isInstanceOf(ConflictException.class);

        Map<String, ExamGrade> proposed = grades(30, 20, 40);
        proposed.put("a", new ExamGrade(1L, "a", 30, GradeSource.SUGGESTED, "", NOW));
        assertThat(ExamResult.pending(version(), proposed)).containsExactly("a");
    }

    @Test
    @DisplayName("a review is asked once, within a week of the result")
    void review() {
        ExamResult result = ExamResult.publish(1L, version(), grades(30, 20, 30), NOW);

        ExamResult asked = result.askForReview(NOW.plusSeconds(3600));
        assertThat(asked.reviewRequestedAt()).isEqualTo(NOW.plusSeconds(3600));
        assertThatThrownBy(() -> asked.askForReview(NOW.plusSeconds(7200))).isInstanceOf(ConflictException.class);
        assertThatThrownBy(() -> result.askForReview(NOW.plusSeconds(8 * 24 * 3600))).isInstanceOf(ConflictException.class);
    }
}
