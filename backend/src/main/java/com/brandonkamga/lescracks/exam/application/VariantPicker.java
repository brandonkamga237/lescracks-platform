package com.brandonkamga.lescracks.exam.application;

import com.brandonkamga.lescracks.exam.domain.model.ExamVariant;
import com.brandonkamga.lescracks.exam.domain.port.ExamAttemptStore;
import com.brandonkamga.lescracks.exam.domain.port.ExamRegistrationStore;
import com.brandonkamga.lescracks.exam.domain.port.ExamVariantStore;

import java.util.List;
import java.util.Optional;
import java.util.Set;

/** Chooses the variant of a candidate who sits the same exam again. */
class VariantPicker {

    private final ExamVariantStore variants;
    private final ExamRegistrationStore registrations;
    private final ExamAttemptStore attempts;

    VariantPicker(ExamVariantStore variants, ExamRegistrationStore registrations, ExamAttemptStore attempts) {
        this.variants = variants;
        this.registrations = registrations;
        this.attempts = attempts;
    }

    boolean hasVariants(Long examId) {
        return !variants.list(examId).isEmpty();
    }

    /** A variant nobody holds and this candidate never sat; failing that, one nobody holds. */
    Optional<Long> another(Long examId, Long accountId) {
        Set<Long> held = registrations.reservedVariants(examId);
        Set<Long> sat = attempts.usedVariants(examId, accountId);
        List<Long> free = variants.list(examId).stream().map(ExamVariant::id).filter(id -> !held.contains(id)).toList();
        return free.stream().filter(id -> !sat.contains(id)).findFirst().or(() -> free.stream().findFirst());
    }
}
