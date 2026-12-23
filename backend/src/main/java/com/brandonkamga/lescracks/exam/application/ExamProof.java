package com.brandonkamga.lescracks.exam.application;

import com.brandonkamga.lescracks.exam.domain.model.StepResult;

import java.util.List;

/**
 * What an exam certificate shows about the attempt that earned it: how each step went, how it was
 * sat, what the grader noted, and the candidate's declaration about AI. No score, no expected answer.
 */
public record ExamProof(String examSlug, String examTitle, List<String> skills, int durationMinutes, boolean individualSubject,
                        List<StepResult> steps, Boolean aiUsed, String aiNote, List<String> remarks) {
}
