package com.brandonkamga.lescracks.exam.application;

import java.util.Optional;

/** What the exams let the certificate page show: the proof of one passed attempt. */
public interface ExamProofs {

    /** Empty when the attempt is not of this exam or has no published result. */
    Optional<ExamProof> find(Long examId, Long attemptId);
}
