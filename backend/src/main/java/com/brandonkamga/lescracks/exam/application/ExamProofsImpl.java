package com.brandonkamga.lescracks.exam.application;

import com.brandonkamga.lescracks.exam.domain.model.Exam;
import com.brandonkamga.lescracks.exam.domain.model.ExamAttempt;
import com.brandonkamga.lescracks.exam.domain.model.ExamGrade;
import com.brandonkamga.lescracks.exam.domain.model.ExamResult;
import com.brandonkamga.lescracks.exam.domain.model.ExamVersion;
import com.brandonkamga.lescracks.exam.domain.model.GradeSource;
import com.brandonkamga.lescracks.exam.domain.port.ExamAttemptStore;
import com.brandonkamga.lescracks.exam.domain.port.ExamGradeStore;
import com.brandonkamga.lescracks.exam.domain.port.ExamResultStore;
import com.brandonkamga.lescracks.exam.domain.port.ExamStore;

import java.util.List;
import java.util.Optional;

public class ExamProofsImpl implements ExamProofs {

    private final ExamStore exams;
    private final ExamAttemptStore attempts;
    private final ExamResultStore results;
    private final ExamGradeStore grades;

    public ExamProofsImpl(ExamStore exams, ExamAttemptStore attempts, ExamResultStore results, ExamGradeStore grades) {
        this.exams = exams;
        this.attempts = attempts;
        this.results = results;
        this.grades = grades;
    }

    @Override
    public Optional<ExamProof> find(Long examId, Long attemptId) {
        Optional<ExamAttempt> attempt = attempts.find(attemptId).filter(found -> found.getExamId().equals(examId));
        Optional<ExamResult> result = attempt.flatMap(found -> results.find(found.getId()));
        Optional<Exam> exam = exams.findById(examId);
        if (attempt.isEmpty() || result.isEmpty() || exam.isEmpty()) return Optional.empty();
        ExamVersion version = exams.findVersion(attempt.get().getVersionId()).orElse(null);
        if (version == null) return Optional.empty();
        // The grader writes these remarks knowing they will be read by others: the field says so.
        List<String> remarks = grades.grades(attemptId).values().stream()
                .filter(grade -> grade.source() == GradeSource.MANUAL && !grade.comment().isEmpty()).map(ExamGrade::comment).toList();
        return Optional.of(new ExamProof(exam.get().getSlug(), exam.get().getTitle(), version.getPresentation().skills(),
                version.getRules().durationMinutes(), attempt.get().getVariantId() != null, result.get().steps(),
                attempt.get().getAiUsed(), attempt.get().getAiNote(), remarks));
    }
}
