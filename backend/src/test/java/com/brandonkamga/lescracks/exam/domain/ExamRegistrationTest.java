package com.brandonkamga.lescracks.exam.domain;

import com.brandonkamga.lescracks.exam.domain.model.ExamRegistration;
import com.brandonkamga.lescracks.exam.domain.model.RegistrationStatus;
import com.brandonkamga.lescracks.shared.exception.ConflictException;

import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import java.time.Instant;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

class ExamRegistrationTest {

    private static final Instant NOW = Instant.parse("2026-12-21T10:00:00Z");
    private static final Instant LATER = NOW.plusSeconds(3600);

    @Test
    @DisplayName("a signup waits for the team, who open the access with a variant or refuse it, once")
    void team() {
        ExamRegistration opened = ExamRegistration.sign(1L, 7L, NOW);
        assertThat(opened.getStatus()).isEqualTo(RegistrationStatus.PENDING);

        opened.open(5L, LATER);
        assertThat(opened.getStatus()).isEqualTo(RegistrationStatus.OPEN);
        assertThat(opened.getVariantId()).isEqualTo(5L);
        assertThat(opened.getDecidedAt()).isEqualTo(LATER);
        assertThatThrownBy(() -> opened.open(6L, LATER)).isInstanceOf(ConflictException.class);
        assertThatThrownBy(() -> opened.refuse(LATER)).isInstanceOf(ConflictException.class);

        ExamRegistration refused = ExamRegistration.sign(1L, 8L, NOW);
        refused.refuse(LATER);
        assertThat(refused.getStatus()).isEqualTo(RegistrationStatus.REFUSED);
        assertThatThrownBy(() -> refused.open(null, LATER)).isInstanceOf(ConflictException.class);
    }

    @Test
    @DisplayName("giving up frees the variant, and signing again asks the team again; a refusal stands")
    void member() {
        ExamRegistration registration = ExamRegistration.sign(1L, 7L, NOW);
        registration.open(5L, NOW);

        registration.withdraw(LATER);
        assertThat(registration.getStatus()).isEqualTo(RegistrationStatus.WITHDRAWN);
        assertThat(registration.getVariantId()).isNull();
        assertThatThrownBy(() -> registration.withdraw(LATER)).isInstanceOf(ConflictException.class);

        registration.signAgain(LATER.plusSeconds(60));
        assertThat(registration.getStatus()).isEqualTo(RegistrationStatus.PENDING);
        assertThat(registration.getCreatedAt()).isEqualTo(LATER.plusSeconds(60));
        assertThat(registration.getDecidedAt()).isNull();
        assertThatThrownBy(() -> registration.signAgain(LATER)).isInstanceOf(ConflictException.class).hasMessageContaining("déjà");

        ExamRegistration refused = ExamRegistration.sign(1L, 8L, NOW);
        refused.refuse(NOW);
        assertThatThrownBy(() -> refused.signAgain(LATER)).isInstanceOf(ConflictException.class).hasMessageContaining("refusée");
    }

    @Test
    @DisplayName("an open access starts one sitting, then it cannot be given up nor started again")
    void sitting() {
        ExamRegistration registration = ExamRegistration.sign(1L, 7L, NOW);
        assertThatThrownBy(() -> registration.startSitting(NOW)).isInstanceOf(ConflictException.class);

        registration.open(5L, NOW);
        registration.startSitting(LATER);

        assertThat(registration.getStatus()).isEqualTo(RegistrationStatus.SITTING);
        assertThat(registration.getVariantId()).isEqualTo(5L);
        assertThatThrownBy(() -> registration.startSitting(LATER)).isInstanceOf(ConflictException.class);
        assertThatThrownBy(() -> registration.withdraw(LATER)).isInstanceOf(ConflictException.class);
    }

    @Test
    @DisplayName("after a failed attempt the access opens again with another variant, from a given day")
    void reopen() {
        ExamRegistration registration = ExamRegistration.sign(1L, 7L, NOW);
        registration.open(5L, NOW);
        assertThatThrownBy(() -> registration.reopen(6L, LATER, NOW)).isInstanceOf(ConflictException.class);
        registration.startSitting(NOW);

        registration.reopen(6L, LATER, NOW);

        assertThat(registration.getStatus()).isEqualTo(RegistrationStatus.OPEN);
        assertThat(registration.getVariantId()).isEqualTo(6L);
        assertThatThrownBy(() -> registration.startSitting(NOW)).isInstanceOf(ConflictException.class);
        registration.startSitting(LATER);
        assertThat(registration.getStatus()).isEqualTo(RegistrationStatus.SITTING);
    }
}
