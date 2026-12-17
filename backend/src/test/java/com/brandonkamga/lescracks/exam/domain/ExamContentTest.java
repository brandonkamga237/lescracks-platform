package com.brandonkamga.lescracks.exam.domain;

import com.brandonkamga.lescracks.exam.domain.model.Block;
import com.brandonkamga.lescracks.exam.domain.model.BlockType;
import com.brandonkamga.lescracks.exam.domain.model.ExamContent;
import com.brandonkamga.lescracks.exam.domain.model.Step;

import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;

class ExamContentTest {

    private static Block block(String id, BlockType type, int points) {
        return new Block(id, type, "Énoncé", points, List.of(), List.of(), "", "", List.of(), false);
    }

    @Test
    @DisplayName("points add up by step and for the whole exam")
    void pointsAddUp() {
        Step first = new Step("Explorer", 0, List.of(block("a", BlockType.WRITTEN, 5), block("b", BlockType.CODE, 10)));
        Step second = new Step("Analyser", 0, List.of(block("c", BlockType.LINK, 20)));

        assertThat(first.points()).isEqualTo(15);
        assertThat(new ExamContent(List.of(first, second)).totalPoints()).isEqualTo(35);
    }

    @Test
    @DisplayName("only what the candidate clicks is graded without a grader")
    void typedAnswersAreSeenByAGrader() {
        assertThat(BlockType.QUIZ.grading().name()).isEqualTo("AUTOMATIC");
        assertThat(BlockType.SPOT.grading().name()).isEqualTo("AUTOMATIC");
        assertThat(BlockType.ORDER.grading().name()).isEqualTo("AUTOMATIC");
        assertThat(BlockType.SHORT.grading().name()).isEqualTo("SUGGESTED");
        assertThat(BlockType.WRITTEN.grading().name()).isEqualTo("MANUAL");
        assertThat(BlockType.CODE.grading().name()).isEqualTo("MANUAL");
    }
}
