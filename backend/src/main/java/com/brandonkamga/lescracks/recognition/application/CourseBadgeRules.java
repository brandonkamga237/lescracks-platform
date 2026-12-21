package com.brandonkamga.lescracks.recognition.application;

import com.brandonkamga.lescracks.recognition.domain.model.Badge;

/** The first course a member finishes earns its badge; the badge is awarded once, so a later course changes nothing. */
public class CourseBadgeRules {

    private final BadgeService badges;

    public CourseBadgeRules(BadgeService badges) {
        this.badges = badges;
    }

    public void onCourseCompleted(Long accountId, String courseTitle) {
        badges.award(Badge.FIRST_COURSE, accountId, "A terminé le cours « " + courseTitle + " »");
    }
}
