package com.brandonkamga.lescracks.exam.application;

import com.brandonkamga.lescracks.exam.domain.model.Exam;
import com.brandonkamga.lescracks.exam.domain.model.ExamVersion;

/**
 * An exam as the editor opens it: the draft being written, or the published version while there
 * is none. {@code publishedNumber} is absent while nothing was published.
 */
public record ExamDetail(Exam exam, ExamVersion version, Integer publishedNumber) {
}
