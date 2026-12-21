package com.brandonkamga.lescracks.exam.domain.port;

import com.brandonkamga.lescracks.exam.domain.model.ExamResultPublished;
import com.brandonkamga.lescracks.exam.domain.model.ExamSubmitted;

/** What the exams tell the rest of the platform; who listens is not their concern. */
public interface ExamEvents {

    void submitted(ExamSubmitted event);

    void resultPublished(ExamResultPublished event);
}
