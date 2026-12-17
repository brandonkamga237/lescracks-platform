package com.brandonkamga.lescracks.exam.domain.model;

import java.util.ArrayList;
import java.util.List;

/** How long the exam lasts, what passes it and when the result is promised. */
public record ExamRules(int durationMinutes, int passPercent, int distinctionPercent, int resultDelayDays) {

    public static ExamRules defaults() {
        return new ExamRules(180, 70, 85, 7);
    }

    List<String> problems() {
        List<String> problems = new ArrayList<>();
        if (durationMinutes < 15 || durationMinutes > 720) problems.add("La durée va de 15 minutes à 12 heures.");
        if (passPercent < 1 || passPercent > 100) problems.add("Le seuil de réussite va de 1 à 100 %.");
        if (distinctionPercent < passPercent || distinctionPercent > 100) {
            problems.add("La distinction se place entre le seuil de réussite et 100 %.");
        }
        if (resultDelayDays < 1 || resultDelayDays > 60) problems.add("Le résultat s’annonce entre 1 et 60 jours.");
        return problems;
    }
}
