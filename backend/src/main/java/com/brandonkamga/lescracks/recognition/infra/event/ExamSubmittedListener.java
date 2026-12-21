package com.brandonkamga.lescracks.recognition.infra.event;

import com.brandonkamga.lescracks.exam.domain.model.ExamSubmitted;
import com.brandonkamga.lescracks.recognition.application.ExamBadgeRules;

import org.springframework.context.event.EventListener;
import org.springframework.stereotype.Component;

/** Runs in the transaction that closed the sitting, so the attempt and its badge go together. */
@Component
public class ExamSubmittedListener {

    private final ExamBadgeRules rules;

    public ExamSubmittedListener(ExamBadgeRules rules) {
        this.rules = rules;
    }

    @EventListener
    public void awardBadge(ExamSubmitted submitted) {
        rules.onExamSubmitted(submitted.accountId(), submitted.examTitle());
    }
}
