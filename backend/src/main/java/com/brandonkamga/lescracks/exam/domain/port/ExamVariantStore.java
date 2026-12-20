package com.brandonkamga.lescracks.exam.domain.port;

import com.brandonkamga.lescracks.exam.domain.model.ExamVariant;

import java.util.List;
import java.util.Optional;

public interface ExamVariantStore {

    /** By label, so that an exam's variants read in the order they were named. */
    List<ExamVariant> list(Long examId);

    Optional<ExamVariant> find(Long examId, Long id);

    boolean labelTaken(Long examId, String label);

    ExamVariant save(ExamVariant variant);

    void delete(Long id);
}
