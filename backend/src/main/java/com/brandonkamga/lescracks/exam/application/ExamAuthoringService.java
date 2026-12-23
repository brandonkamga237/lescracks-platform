package com.brandonkamga.lescracks.exam.application;

import com.brandonkamga.lescracks.exam.domain.model.ExamSummary;

import java.util.Collection;
import java.util.List;

/** What the team does to build an exam. */
public interface ExamAuthoringService {

    List<ExamSummary> list();

    ExamDetail require(Long id);

    ExamDetail create(String title);

    /** Writes the draft, starting a new version when the last one is published. */
    ExamDetail save(Long id, ExamDraft draft);

    ExamDetail publish(Long id);

    /** Files the exam under a theme and tags; this changes the exam, not a version, so it works on a published one. */
    ExamDetail classify(Long id, Long categoryId, Collection<Long> tagIds);

    /** Takes a published exam offline: nobody signs up or starts, what is under way finishes. */
    ExamDetail retire(Long id);

    /** Puts an exam taken offline back in the list. */
    ExamDetail reopen(Long id);

    /** Only an exam that was never published: someone may have sat a published one. */
    void delete(Long id);
}
