package com.brandonkamga.lescracks.exam.api.dto;

import com.brandonkamga.lescracks.exam.domain.model.ExamRules;

public record RulesBody(int durationMinutes, int passPercent, int distinctionPercent, int resultDelayDays) {

    static RulesBody of(ExamRules rules) {
        return new RulesBody(rules.durationMinutes(), rules.passPercent(), rules.distinctionPercent(), rules.resultDelayDays());
    }

    ExamRules toModel() {
        return new ExamRules(durationMinutes, passPercent, distinctionPercent, resultDelayDays);
    }
}
