package com.brandonkamga.lescracks.exam.domain.port;

import com.brandonkamga.lescracks.exam.domain.model.ExamGrade;

import java.util.Collection;
import java.util.List;
import java.util.Map;

public interface ExamGradeStore {

    /** The grades of an attempt by block id, in one query. */
    Map<String, ExamGrade> grades(Long attemptId);

    /** How many questions of each attempt have a grade, in one query for all of them. */
    Map<Long, Long> countGraded(Collection<Long> attemptIds);

    /** Keeps the grade of a question, replacing the previous one. */
    void save(ExamGrade grade);

    void saveAll(List<ExamGrade> grades);
}
