package com.brandonkamga.lescracks.exam.application;

import com.brandonkamga.lescracks.storage.domain.StorageService;
import com.brandonkamga.lescracks.storage.domain.Upload;

/** The pictures of exam subjects, kept where only the exam routes can reach them. */
public interface ExamImageService {

    /** Keeps the picture and returns the key a subject refers to it by. */
    String add(Upload upload);

    StorageService.StoredObject require(String key);
}
