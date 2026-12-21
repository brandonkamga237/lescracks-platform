package com.brandonkamga.lescracks.exam.application;

import com.brandonkamga.lescracks.exam.domain.model.ExamAttempt;
import com.brandonkamga.lescracks.exam.domain.model.ExamResult;

/** An attempt as the team lists it: whose, how far the grading went, and the published result if any. */
public record AttemptLine(ExamAttempt attempt, String name, String email, int graded, int toGrade, ExamResult result) {
}
