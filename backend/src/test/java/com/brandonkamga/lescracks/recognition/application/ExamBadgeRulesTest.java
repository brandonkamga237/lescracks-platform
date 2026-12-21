package com.brandonkamga.lescracks.recognition.application;

import com.brandonkamga.lescracks.recognition.domain.model.Badge;
import com.brandonkamga.lescracks.recognition.domain.model.MemberBadge;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import static org.assertj.core.api.Assertions.assertThat;

class ExamBadgeRulesTest {

    private final InMemoryRecognition.Badges badges = new InMemoryRecognition.Badges();
    private final InMemoryRecognition.Awards awards = new InMemoryRecognition.Awards();
    private final ExamBadgeRules rules = new ExamBadgeRules(new BadgeServiceImpl(badges, awards, null, null, null));

    @BeforeEach
    void setUp() {
        badges.awards = awards;
        badges.save(Badge.builder().code(Badge.FIRST_EXAM).name("Premier examen").description("d").system(true).build());
    }

    @Test
    @DisplayName("the first exam sat earns the badge with the exam in its reason, and the next ones change nothing")
    void firstExamOnce() {
        rules.onExamSubmitted(7L, "Atlantic");
        rules.onExamSubmitted(7L, "Autre");

        assertThat(awards.findByUser(7L)).hasSize(1);
        MemberBadge held = awards.findByUser(7L).get(0);
        assertThat(held.getBadge().getCode()).isEqualTo(Badge.FIRST_EXAM);
        assertThat(held.getReason()).isEqualTo("A passé l’examen « Atlantic »");
    }
}
