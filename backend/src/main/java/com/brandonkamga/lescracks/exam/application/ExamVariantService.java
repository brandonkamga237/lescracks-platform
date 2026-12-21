package com.brandonkamga.lescracks.exam.application;

import com.brandonkamga.lescracks.exam.domain.model.ExamVariant;
import com.brandonkamga.lescracks.storage.domain.StorageService;
import com.brandonkamga.lescracks.storage.domain.Upload;

import java.util.Map;

/** The variants of an exam: imported from outside, read and removed by the team only. */
public interface ExamVariantService {

    /** The variants, and what the exam currently asks of each of them. */
    VariantsOverview overview(Long examId);

    /** Keeps the file, if any, and the expected answers. The file is optional: some exams hand out none. */
    ExamVariant add(Long examId, String label, Upload file, Map<String, String> answers);

    void remove(Long examId, Long id);

    /** The file of a variant, with the name it was imported under. */
    VariantFile file(Long examId, Long id);

    record VariantFile(String name, StorageService.StoredObject content) {
    }
}
