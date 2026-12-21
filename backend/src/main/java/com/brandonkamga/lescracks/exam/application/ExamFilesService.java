package com.brandonkamga.lescracks.exam.application;

import com.brandonkamga.lescracks.storage.domain.StorageService;
import com.brandonkamga.lescracks.storage.domain.Upload;

/** The files of a sitting: the one handed to the candidate, and the ones they hand back. */
public interface ExamFilesService {

    /** Keeps the file sent for a deposit question, replacing the previous one. */
    void deposit(String slug, String email, String blockId, Upload file);

    /** The candidate's own working file. */
    WorkFile workFile(String slug, String email);

    /** What a candidate handed in for a deposit question, for the team. */
    WorkFile deposit(Long examId, Long attemptId, String blockId);

    /** A picture of the subject, only if the exam this candidate sits shows it. */
    StorageService.StoredObject image(String slug, String email, String key);

    record WorkFile(String name, StorageService.StoredObject content) {
    }
}
