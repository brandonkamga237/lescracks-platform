package com.brandonkamga.lescracks.exam.application;

import com.brandonkamga.lescracks.exam.domain.model.ExamContent;
import com.brandonkamga.lescracks.exam.domain.model.ExamRules;
import com.brandonkamga.lescracks.exam.domain.model.Presentation;

/** Everything the editor holds, saved in one go. */
public record ExamDraft(String title, Presentation presentation, ExamRules rules, ExamContent content) {
}
