package com.brandonkamga.lescracks.exam.api.dto;

import com.brandonkamga.lescracks.exam.application.VariantsOverview;
import com.brandonkamga.lescracks.exam.domain.model.ExamVariant;

import java.time.Instant;
import java.util.List;
import java.util.Map;
import java.util.Set;

/** The variants beside what the exam asks of them; the expected answers are for the team only. */
public record VariantsResponse(Set<String> expectedKeys, boolean needsFile, List<Variant> variants) {

    public record Variant(Long id, String label, String fileName, Long fileSize, Map<String, String> answers,
                          List<String> missingKeys, Instant createdAt) {

        static Variant of(ExamVariant variant, Set<String> expectedKeys) {
            return new Variant(variant.id(), variant.label(), variant.fileName(), variant.hasFile() ? variant.fileSize() : null,
                    variant.answers(), variant.missing(expectedKeys), variant.createdAt());
        }
    }

    public static VariantsResponse of(VariantsOverview overview) {
        return new VariantsResponse(overview.expectedKeys(), overview.needsFile(),
                overview.variants().stream().map(variant -> Variant.of(variant, overview.expectedKeys())).toList());
    }

    public static Variant of(ExamVariant variant) {
        return Variant.of(variant, Set.of());
    }
}
