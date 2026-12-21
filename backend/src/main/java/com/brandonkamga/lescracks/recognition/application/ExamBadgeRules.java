package com.brandonkamga.lescracks.recognition.application;

import com.brandonkamga.lescracks.recognition.domain.model.Badge;

/** The first exam a member sits earns its badge, passed or not; it is awarded once, so a later exam changes nothing. */
public class ExamBadgeRules {

    private final BadgeService badges;

    public ExamBadgeRules(BadgeService badges) {
        this.badges = badges;
    }

    public void onExamSubmitted(Long accountId, String examTitle) {
        badges.award(Badge.FIRST_EXAM, accountId, "A passé l’examen « " + examTitle + " »");
    }
}
