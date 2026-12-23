package com.brandonkamga.lescracks.exam.domain.port;

import com.brandonkamga.lescracks.exam.domain.model.ExamGrade;

import java.util.Collection;
import java.util.List;
import java.util.Map;

public interface ExamGradeStore {

    /** The grades of an attempt by block id, in one query. */
    Map<String, ExamGrade> grades(Long attemptId);

    /** The grades of several attempts, by attempt then block id, in one query; an attempt without any is absent. */
    Map<Long, Map<String, ExamGrade>> gradesOf(Collection<Long> attemptIds);

    /** Keeps the grade of a question, replacing the previous one. */
    void save(ExamGrade grade);

    void saveAll(List<ExamGrade> grades);
}
