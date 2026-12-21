package com.brandonkamga.lescracks.exam.application;

import com.brandonkamga.lescracks.storage.domain.StorageService;
import com.brandonkamga.lescracks.storage.domain.Upload;

/** The pictures of exam subjects, kept where only the exam routes can reach them. */
public interface ExamImageService {

    /** What a subject's text puts before a picture's key. */
    String REFERENCE = "exam-image:";

    /** Keeps the picture and returns the key a subject refers to it by. */
    String add(Upload upload);

    StorageService.StoredObject require(String key);
}
