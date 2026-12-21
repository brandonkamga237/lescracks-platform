package com.brandonkamga.lescracks.exam.domain;

import com.brandonkamga.lescracks.exam.domain.model.AttemptStatus;
import com.brandonkamga.lescracks.exam.domain.model.ExamAttempt;
import com.brandonkamga.lescracks.exam.domain.model.ExamRegistration;
import com.brandonkamga.lescracks.exam.domain.model.ExamRules;
import com.brandonkamga.lescracks.exam.domain.model.ExamVersion;
import com.brandonkamga.lescracks.shared.exception.BadRequestException;
import com.brandonkamga.lescracks.shared.exception.ConflictException;

import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import java.time.Instant;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

class ExamAttemptTest {

    private static final Instant START = Instant.parse("2026-12-21T10:00:00Z");

    private static ExamAttempt started() {
        ExamRegistration registration = ExamRegistration.builder().id(3L).examId(1L).accountId(7L).variantId(5L).build();
        ExamVersion version = ExamVersion.builder().id(9L).rules(new ExamRules(120, 70, 85, 7)).build();
        return ExamAttempt.start(registration, version, START);
    }

    @Test
    @DisplayName("an attempt keeps the version and variant it started with, and its deadline is the exam's duration away")
    void start() {
        ExamAttempt attempt = started();

        assertThat(attempt.getVersionId()).isEqualTo(9L);
        assertThat(attempt.getVariantId()).isEqualTo(5L);
        assertThat(attempt.getDeadlineAt()).isEqualTo(START.plusSeconds(120 * 60));
        assertThat(attempt.inProgress()).isTrue();
    }

    @Test
    @DisplayName("answers are taken until the time is up, a deposit five minutes more")
    void time() {
        ExamAttempt attempt = started();
        Instant over = attempt.getDeadlineAt().plusSeconds(1);

        attempt.requireWritable(attempt.getDeadlineAt());
        assertThatThrownBy(() -> attempt.requireWritable(over)).isInstanceOf(ConflictException.class);
        attempt.requireDepositable(attempt.getDeadlineAt().plusSeconds(299));
        assertThatThrownBy(() -> attempt.requireDepositable(attempt.getDeadlineAt().plusSeconds(301))).isInstanceOf(ConflictException.class);
    }

    @Test
    @DisplayName("sending the exam says whether an AI was used, and where, and freezes the attempt")
    void submit() {
        ExamAttempt attempt = started();
        assertThatThrownBy(() -> attempt.submit(true, "  ", START)).isInstanceOf(BadRequestException.class);

        attempt.submit(true, " pour le script de la question 12 ", START.plusSeconds(600));

        assertThat(attempt.getStatus()).isEqualTo(AttemptStatus.SUBMITTED);
        assertThat(attempt.getAiNote()).isEqualTo("pour le script de la question 12");
        assertThat(attempt.getSubmittedOnTime()).isTrue();
        assertThatThrownBy(() -> attempt.submit(false, null, START)).isInstanceOf(ConflictException.class);
        assertThatThrownBy(() -> attempt.requireWritable(START)).isInstanceOf(ConflictException.class);
    }

    @Test
    @DisplayName("an attempt sent after the time is up, or closed by the server, is marked as late")
    void late() {
        ExamAttempt sent = started();
        sent.submit(false, "ignored", sent.getDeadlineAt().plusSeconds(30));
        assertThat(sent.getSubmittedOnTime()).isFalse();
        assertThat(sent.getAiNote()).isNull();

        ExamAttempt closed = started();
        closed.submitForTimeUp(closed.getDeadlineAt().plusSeconds(400));
        assertThat(closed.getStatus()).isEqualTo(AttemptStatus.SUBMITTED);
        assertThat(closed.getSubmittedOnTime()).isFalse();
        assertThat(closed.getAiUsed()).isNull();
    }
}
