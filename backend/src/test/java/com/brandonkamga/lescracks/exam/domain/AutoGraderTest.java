package com.brandonkamga.lescracks.exam.domain;

import com.brandonkamga.lescracks.exam.domain.model.AutoGrader;
import com.brandonkamga.lescracks.exam.domain.model.Block;
import com.brandonkamga.lescracks.exam.domain.model.BlockType;
import com.brandonkamga.lescracks.exam.domain.model.GradeSource;

import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import java.util.List;
import java.util.Map;

import static org.assertj.core.api.Assertions.assertThat;

class AutoGraderTest {

    private static Block block(BlockType type, List<String> options, List<Integer> correct, String key) {
        return new Block("b", type, "Énoncé", 4, options, correct, key, "", List.of(), false);
    }

    @Test
    @DisplayName("a quiz gives all its points for exactly the right choices, in any order, and none otherwise")
    void quiz() {
        Block quiz = block(BlockType.QUIZ, List.of("a", "b", "c"), List.of(0, 2), "");

        assertThat(AutoGrader.grade(quiz, "[2,0]", Map.of()).orElseThrow().points()).isEqualTo(4);
        assertThat(AutoGrader.grade(quiz, "[0]", Map.of()).orElseThrow().points()).isZero();
        assertThat(AutoGrader.grade(quiz, "[0,1,2]", Map.of()).orElseThrow().points()).isZero();
        assertThat(AutoGrader.grade(quiz, null, Map.of()).orElseThrow().points()).isZero();
        assertThat(AutoGrader.grade(quiz, "\"texte\"", Map.of()).orElseThrow().points()).isZero();
        assertThat(AutoGrader.grade(quiz, "[0,2]", Map.of()).orElseThrow().source()).isEqualTo(GradeSource.AUTO);
    }

    @Test
    @DisplayName("a spot question works like a quiz on the lines picked")
    void spot() {
        Block spot = block(BlockType.SPOT, List.of("l1", "l2", "l3"), List.of(1), "");

        assertThat(AutoGrader.grade(spot, "[1]", Map.of()).orElseThrow().points()).isEqualTo(4);
        assertThat(AutoGrader.grade(spot, "[1,2]", Map.of()).orElseThrow().points()).isZero();
    }

    @Test
    @DisplayName("an order is right only when every stage is where it belongs")
    void order() {
        Block order = block(BlockType.ORDER, List.of("un", "deux", "trois"), List.of(), "");

        assertThat(AutoGrader.grade(order, "[0,1,2]", Map.of()).orElseThrow().points()).isEqualTo(4);
        assertThat(AutoGrader.grade(order, "[1,0,2]", Map.of()).orElseThrow().points()).isZero();
        assertThat(AutoGrader.grade(order, "[0,1]", Map.of()).orElseThrow().points()).isZero();
        assertThat(AutoGrader.grade(order, null, Map.of()).orElseThrow().points()).isZero();
    }

    @Test
    @DisplayName("a short answer is compared with the variant's, spaces and case aside, and left for a grader to confirm")
    void shortAnswer() {
        Block shortAnswer = block(BlockType.SHORT, List.of(), List.of(), "commit_bug");
        Map<String, String> expected = Map.of("commit_bug", "A1B2C3D");

        AutoGrader.Mark right = AutoGrader.grade(shortAnswer, "\"  a1b2c3d \"", expected).orElseThrow();
        assertThat(right.points()).isEqualTo(4);
        assertThat(right.source()).isEqualTo(GradeSource.SUGGESTED);
        assertThat(AutoGrader.grade(shortAnswer, "\"autre\"", expected).orElseThrow().points()).isZero();
        assertThat(AutoGrader.grade(shortAnswer, "\"a1b2c3d\"", Map.of())).isEmpty();
    }

    @Test
    @DisplayName("what is written at length, code, links and files are left to a grader")
    void manual() {
        for (BlockType type : List.of(BlockType.WRITTEN, BlockType.CODE, BlockType.LINK, BlockType.DEPOSIT)) {
            assertThat(AutoGrader.grade(block(type, List.of(), List.of(), ""), "\"x\"", Map.of())).isEmpty();
        }
    }
}
