package com.brandonkamga.lescracks.exam.domain;

import com.brandonkamga.lescracks.exam.domain.model.BlockType;

import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import static org.assertj.core.api.Assertions.assertThat;

class BlockTypeTest {

    @Test
    @DisplayName("an instruction, a recall and a file ask nothing; every other kind expects an answer")
    void asksAnswer() {
        assertThat(BlockType.TEXT.asksAnswer()).isFalse();
        assertThat(BlockType.RECALL.asksAnswer()).isFalse();
        assertThat(BlockType.FILE.asksAnswer()).isFalse();
        assertThat(BlockType.QUIZ.asksAnswer()).isTrue();
        assertThat(BlockType.CODE.asksAnswer()).isTrue();
        assertThat(BlockType.DEPOSIT.asksAnswer()).isTrue();
    }
}
