package com.brandonkamga.lescracks.exam.application;

import com.brandonkamga.lescracks.exam.domain.model.Block;
import com.brandonkamga.lescracks.exam.domain.model.BlockType;
import com.brandonkamga.lescracks.exam.domain.model.ExamAttempt;
import com.brandonkamga.lescracks.exam.domain.model.ExamContent;
import com.brandonkamga.lescracks.exam.domain.model.ExamGrade;
import com.brandonkamga.lescracks.exam.domain.model.ExamResult;
import com.brandonkamga.lescracks.exam.domain.model.ExamRules;
import com.brandonkamga.lescracks.exam.domain.model.GradeSource;
import com.brandonkamga.lescracks.exam.domain.model.Presentation;
import com.brandonkamga.lescracks.exam.domain.model.Step;
import com.brandonkamga.lescracks.exam.domain.model.StepResult;
import com.brandonkamga.lescracks.taxonomy.application.TaxonomyService;

import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import java.time.Instant;
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.mock;

class ExamProofsTest {

    private static final Instant NOW = Instant.parse("2026-12-21T10:00:00Z");

    private final MovingClock clock = new MovingClock(NOW);
    private final InMemoryExamStore exams = new InMemoryExamStore();
    private final InMemoryExamAttemptStore attempts = new InMemoryExamAttemptStore();
    private final InMemoryExamGradeStore grades = new InMemoryExamGradeStore();
    private final InMemoryExamResultStore results = new InMemoryExamResultStore();
    private final ExamProofs proofs = new ExamProofsImpl(exams, attempts, results, grades);

    @Test
    @DisplayName("a proof shows the steps, the context, the AI declaration and the grader's remarks, never a score or an expected answer")
    void proof() {
        ExamAuthoringService authoring = new ExamAuthoringServiceImpl(exams, mock(TaxonomyService.class), clock);
        Long exam = authoring.create("Linux").exam().getId();
        Block written = new Block("w1", BlockType.WRITTEN, "Explique.", 10, List.of(), List.of(), "", "", List.of(), true);
        authoring.save(exam, new ExamDraft("Linux", new Presentation("Résumé", List.of("Trier", "Analyser"), "", "", "", "", ""),
                new ExamRules(180, 70, 85, 7), new ExamContent(List.of(new Step("Explorer", 0, List.of(written))))));
        authoring.publish(exam);
        Long version = exams.findLatestPublished(exam).orElseThrow().getId();
        ExamAttempt attempt = attempts.save(ExamAttempt.builder().registrationId(1L).examId(exam).accountId(7L).versionId(version).variantId(3L)
                .startedAt(NOW).deadlineAt(NOW.plusSeconds(600)).aiUsed(true).aiNote("pour un script").build());
        grades.save(new ExamGrade(attempt.getId(), "w1", 9, GradeSource.MANUAL, "Raisonnement clair.", NOW));
        results.save(new ExamResult(attempt.getId(), 9, 10, 90, true, true, List.of(new StepResult("Explorer", 9, 10, true)), NOW, null));

        ExamProof proof = proofs.find(exam, attempt.getId()).orElseThrow();

        assertThat(proof.examSlug()).isEqualTo("linux");
        assertThat(proof.skills()).containsExactly("Trier", "Analyser");
        assertThat(proof.durationMinutes()).isEqualTo(180);
        assertThat(proof.individualSubject()).isTrue();
        assertThat(proof.steps()).extracting(StepResult::title).containsExactly("Explorer");
        assertThat(proof.aiNote()).isEqualTo("pour un script");
        assertThat(proof.remarks()).containsExactly("Raisonnement clair.");
    }

    @Test
    @DisplayName("an attempt without a published result, or of another exam, has no proof")
    void none() {
        ExamAttempt attempt = attempts.save(ExamAttempt.builder().registrationId(1L).examId(1L).accountId(7L).versionId(1L).startedAt(NOW).deadlineAt(NOW).build());

        assertThat(proofs.find(1L, attempt.getId())).isEmpty();
        assertThat(proofs.find(2L, attempt.getId())).isEmpty();
        assertThat(proofs.find(1L, 99L)).isEmpty();
    }
}
