package com.brandonkamga.lescracks.exam.application;

import com.brandonkamga.lescracks.exam.domain.model.ExamVariant;

import java.util.List;
import java.util.Set;

/**
 * An exam's variants beside what its current version asks of them: the keys of its short answers,
 * and whether each candidate must be handed a file.
 */
public record VariantsOverview(List<ExamVariant> variants, Set<String> expectedKeys, boolean needsFile) {
}
