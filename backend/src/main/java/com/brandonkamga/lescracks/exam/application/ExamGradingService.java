package com.brandonkamga.lescracks.exam.application;

import com.brandonkamga.lescracks.exam.domain.model.ExamGrade;
import com.brandonkamga.lescracks.exam.domain.model.ExamResult;

import java.util.List;

/** What the team does with the attempts that were sent: reading, grading, publishing the result. */
public interface ExamGradingService {

    /** The attempts of an exam, the oldest first, with how far each has been graded. */
    List<AttemptLine> listAttempts(Long examId);

    AttemptReview requireAttempt(Long examId, Long attemptId);

    /** Gives the points of one question; a proposal of the platform becomes the grader's. */
    ExamGrade grade(Long examId, Long attemptId, String blockId, int points, String comment);

    /**
     * Freezes the result and tells the candidate by email. A failure opens the next attempt, with
     * another variant, after two weeks, then after three months.
     */
    ExamResult publish(Long examId, Long attemptId);
}
