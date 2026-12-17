package com.brandonkamga.lescracks.exam.domain.port;

import com.brandonkamga.lescracks.exam.domain.model.Exam;
import com.brandonkamga.lescracks.exam.domain.model.ExamSummary;
import com.brandonkamga.lescracks.exam.domain.model.ExamVersion;

import java.util.List;
import java.util.Optional;

public interface ExamStore {

    /** The most recently touched first. */
    List<ExamSummary> list();

    Optional<Exam> findById(Long id);

    boolean slugTaken(String slug);

    Exam save(Exam exam);

    void delete(Long id);

    Optional<ExamVersion> findDraft(Long examId);

    Optional<ExamVersion> findLatestPublished(Long examId);

    ExamVersion saveVersion(ExamVersion version);
}
