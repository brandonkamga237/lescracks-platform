package com.brandonkamga.lescracks.exam.application;

import com.brandonkamga.lescracks.exam.domain.model.Exam;
import com.brandonkamga.lescracks.exam.domain.model.ExamAttempt;
import com.brandonkamga.lescracks.exam.domain.model.ExamVariant;
import com.brandonkamga.lescracks.exam.domain.model.ExamVersion;
import com.brandonkamga.lescracks.exam.domain.model.VersionStatus;
import com.brandonkamga.lescracks.shared.exception.ConflictException;
import com.brandonkamga.lescracks.shared.exception.NotFoundException;
import com.brandonkamga.lescracks.storage.domain.PrivateStorage;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import java.time.Instant;
import java.util.Map;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.verifyNoMoreInteractions;

class ExamRemovalServiceTest {

    private static final Instant NOW = Instant.parse("2026-12-24T10:00:00Z");

    private final InMemoryExamStore exams = new InMemoryExamStore();
    private final InMemoryExamVariantStore variants = new InMemoryExamVariantStore();
    private final InMemoryExamAttemptStore attempts = new InMemoryExamAttemptStore();
    private final PrivateStorage storage = mock(PrivateStorage.class);
    private final ExamRemovalService removal = new ExamRemovalServiceImpl(exams, variants, attempts, storage);
    private Long examId;
    private ExamAttempt attempt;

    @BeforeEach
    void aPublishedExamSomeoneSat() {
        examId = exams.save(Exam.builder().slug("git").title("Git").createdAt(NOW).updatedAt(NOW).build()).getId();
        ExamVersion version = ExamVersion.draft(examId, 1, NOW).toBuilder().status(VersionStatus.PUBLISHED).build();
        Long versionId = exams.saveVersion(version).getId();
        variants.save(ExamVariant.create(examId, "101", "boutique-101.tar.gz", 3, Map.of(), NOW).kept("variant-key"));
        variants.save(ExamVariant.create(examId, "102", null, 0, Map.of(), NOW));
        attempt = attempts.save(ExamAttempt.builder().registrationId(1L).examId(examId).accountId(1L).versionId(versionId).startedAt(NOW).deadlineAt(NOW.plusSeconds(3600)).build());
        attempts.saveAnswer(attempt.getId(), "d1", "{\"key\":\"deposit-key\",\"name\":\"rendu.zip\",\"size\":12}", NOW);
    }

    @Test
    @DisplayName("a published exam goes with the files of its variants and of its copies")
    void remove() {
        attempt.submit(false, null, NOW.plusSeconds(60));
        attempts.save(attempt);

        removal.remove(examId);

        assertThat(exams.findById(examId)).isEmpty();
        verify(storage).delete("variant-key");
        verify(storage).delete("deposit-key");
        verifyNoMoreInteractions(storage);
    }

    @Test
    @DisplayName("nothing goes while a candidate is sitting the exam")
    void sitting() {
        assertThatThrownBy(() -> removal.remove(examId)).isInstanceOf(ConflictException.class);

        assertThat(exams.findById(examId)).isPresent();
        verifyNoInteractions(storage);
    }

    @Test
    @DisplayName("an unknown exam answers not found")
    void unknown() {
        assertThatThrownBy(() -> removal.remove(999L)).isInstanceOf(NotFoundException.class);
    }
}
