package com.brandonkamga.lescracks.exam.domain.model;

import com.brandonkamga.lescracks.shared.exception.BadRequestException;
import com.brandonkamga.lescracks.shared.exception.ConflictException;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.Duration;
import java.time.Instant;

/**
 * One sitting of an exam, tied to the version published when it started. The server holds the
 * clock: {@code deadlineAt} is fixed at the start and nothing the candidate does moves it.
 */
@Data
@Builder(toBuilder = true)
@NoArgsConstructor
@AllArgsConstructor
public class ExamAttempt {

    /** Only a deposit may still be sent this long after the time is up. */
    public static final Duration GRACE = Duration.ofMinutes(5);
    public static final int MAX_NOTE = 2000;

    private Long id;
    private Long registrationId;
    private Long examId;
    private Long accountId;
    private Long versionId;
    private Long variantId;
    @Builder.Default
    private int number = 1;
    @Builder.Default
    private AttemptStatus status = AttemptStatus.IN_PROGRESS;
    private Instant startedAt;
    private Instant deadlineAt;
    private Instant submittedAt;
    /** False when the time ran out before the candidate sent it. */
    private Boolean submittedOnTime;
    private Boolean aiUsed;
    private String aiNote;

    public static ExamAttempt start(ExamRegistration registration, ExamVersion version, Instant now) {
        return ExamAttempt.builder()
                .registrationId(registration.getId()).examId(registration.getExamId()).accountId(registration.getAccountId())
                .versionId(version.getId()).variantId(registration.getVariantId())
                .startedAt(now).deadlineAt(now.plus(Duration.ofMinutes(version.getRules().durationMinutes())))
                .build();
    }

    public boolean inProgress() {
        return status == AttemptStatus.IN_PROGRESS;
    }

    public boolean timeIsUp(Instant now) {
        return now.isAfter(deadlineAt);
    }

    /** Whether even a deposit is too late. */
    public boolean graceIsOver(Instant now) {
        return now.isAfter(deadlineAt.plus(GRACE));
    }

    /** Written answers are taken until the time is up. */
    public void requireWritable(Instant now) {
        if (!inProgress()) throw new ConflictException("Cette tentative est terminée.");
        if (timeIsUp(now)) throw new ConflictException("Le temps est écoulé : tes réponses sont enregistrées telles quelles.");
    }

    /** A file may be sent a few minutes late: a slow upload must not cost the candidate their work. */
    public void requireDepositable(Instant now) {
        if (!inProgress()) throw new ConflictException("Cette tentative est terminée.");
        if (graceIsOver(now)) throw new ConflictException("Le temps est écoulé, même la marge pour envoyer un fichier.");
    }

    public void submit(Boolean aiUsed, String aiNote, Instant now) {
        if (!inProgress()) throw new ConflictException("Cette tentative est déjà terminée.");
        String note = aiNote == null ? "" : aiNote.strip();
        if (note.length() > MAX_NOTE) throw new BadRequestException("Dis en " + MAX_NOTE + " caractères au plus où et comment tu as utilisé une IA.");
        if (Boolean.TRUE.equals(aiUsed) && note.isEmpty()) throw new BadRequestException("Dis où et comment tu as utilisé une IA.");
        this.aiUsed = aiUsed;
        this.aiNote = Boolean.TRUE.equals(aiUsed) ? note : null;
        status = AttemptStatus.SUBMITTED;
        submittedAt = now;
        submittedOnTime = !timeIsUp(now);
    }

    /** A problem on our side: the attempt no longer counts. */
    public void cancel() {
        if (status == AttemptStatus.CANCELLED) throw new ConflictException("Cette tentative est déjà annulée.");
        status = AttemptStatus.CANCELLED;
    }

    /** What is saved when the time ran out and the candidate did not send it themselves. */
    public void submitForTimeUp(Instant now) {
        if (!inProgress()) return;
        status = AttemptStatus.SUBMITTED;
        submittedAt = now;
        submittedOnTime = false;
    }
}
