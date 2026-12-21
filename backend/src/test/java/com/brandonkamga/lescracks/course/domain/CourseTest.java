package com.brandonkamga.lescracks.course.domain;

import com.brandonkamga.lescracks.course.domain.model.Course;
import com.brandonkamga.lescracks.course.domain.model.CourseStatus;
import com.brandonkamga.lescracks.shared.exception.BadRequestException;

import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import java.time.Instant;
import java.util.Set;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

class CourseTest {

    private static final Instant NOW = Instant.parse("2026-12-21T10:00:00Z");
    private static final Instant LATER = Instant.parse("2026-12-22T10:00:00Z");

    private static Course course() {
        return Course.builder().id(1L).slug("git").title("Git").createdAt(NOW).updatedAt(NOW).build();
    }

    @Test
    @DisplayName("what is written is trimmed and kept, and too long a text is refused with its name")
    void edit() {
        Course course = course();

        course.edit("  Git, les bases ", " Sauvegarder son travail ", "Savoir ouvrir un terminal", "", LATER);

        assertThat(course.getTitle()).isEqualTo("Git, les bases");
        assertThat(course.getSummary()).isEqualTo("Sauvegarder son travail");
        assertThat(course.getCoverImage()).isNull();
        assertThat(course.getUpdatedAt()).isEqualTo(LATER);
        assertThatThrownBy(() -> course.edit(" ", "", "", null, LATER)).hasMessage("Donne un titre au cours.");
        assertThatThrownBy(() -> course.edit("Git", "x".repeat(601), "", null, LATER)).hasMessage("Le résumé dépasse 600 caractères.");
        assertThatThrownBy(() -> course.edit("Git", "", "x".repeat(301), null, LATER)).hasMessage("Les prérequis dépasse 300 caractères.");
    }

    @Test
    @DisplayName("a cover is an image of the platform, never someone else's address")
    void cover() {
        Course course = course();

        course.edit("Git", "", "", "/api/files/cover.jpg", LATER);

        assertThat(course.getCoverImage()).isEqualTo("/api/files/cover.jpg");
        assertThatThrownBy(() -> course.edit("Git", "", "", "https://exemple.fr/a.jpg", LATER)).isInstanceOf(BadRequestException.class);
    }

    @Test
    @DisplayName("a course cannot be its own next course")
    void follow() {
        Course course = course();

        course.follow(2L);

        assertThat(course.getNextCourseId()).isEqualTo(2L);
        assertThatThrownBy(() -> course.follow(1L)).hasMessage("Un cours ne peut pas être sa propre suite.");
        course.follow(null);
        assertThat(course.getNextCourseId()).isNull();
    }

    @Test
    @DisplayName("publishing names what is missing, and stamps the date only the first time")
    void publish() {
        Course course = course();

        assertThatThrownBy(() -> course.publish(0, NOW))
                .hasMessage("Pour publier ce cours, il faut un résumé, un thème, au moins une leçon.");

        course.edit("Git", "Un résumé", "", null, NOW);
        course.file(7L, Set.of());
        course.publish(3, NOW);
        course.unpublish(LATER);
        course.publish(3, LATER);

        assertThat(course.getStatus()).isEqualTo(CourseStatus.PUBLISHED);
        assertThat(course.getPublishedAt()).isEqualTo(NOW);
        assertThat(course.path()).isEqualTo("/cours/git");
    }
}
