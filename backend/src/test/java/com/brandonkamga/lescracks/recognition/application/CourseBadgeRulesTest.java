package com.brandonkamga.lescracks.recognition.application;

import com.brandonkamga.lescracks.recognition.domain.model.Badge;
import com.brandonkamga.lescracks.recognition.domain.model.MemberBadge;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import static org.assertj.core.api.Assertions.assertThat;

class CourseBadgeRulesTest {

    private final InMemoryRecognition.Badges badges = new InMemoryRecognition.Badges();
    private final InMemoryRecognition.Awards awards = new InMemoryRecognition.Awards();
    private final CourseBadgeRules rules = new CourseBadgeRules(new BadgeServiceImpl(badges, awards, null, null, null));

    @BeforeEach
    void setUp() {
        badges.awards = awards;
        badges.save(Badge.builder().code(Badge.FIRST_COURSE).name("Premier cours").description("d").system(true).build());
    }

    @Test
    @DisplayName("the first course finished earns the badge with the course in its reason, and the next ones change nothing")
    void firstCourseOnce() {
        rules.onCourseCompleted(7L, "Git");
        rules.onCourseCompleted(7L, "Linux");

        assertThat(awards.findByUser(7L)).hasSize(1);
        MemberBadge held = awards.findByUser(7L).get(0);
        assertThat(held.getBadge().getCode()).isEqualTo(Badge.FIRST_COURSE);
        assertThat(held.getReason()).isEqualTo("A terminé le cours « Git »");
    }

    @Test
    @DisplayName("each member earns their own badge")
    void perMember() {
        rules.onCourseCompleted(7L, "Git");
        rules.onCourseCompleted(8L, "Git");

        assertThat(awards.findByUser(7L)).hasSize(1);
        assertThat(awards.findByUser(8L)).hasSize(1);
    }
}
