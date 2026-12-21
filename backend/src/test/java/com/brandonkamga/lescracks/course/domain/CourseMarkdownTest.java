package com.brandonkamga.lescracks.course.domain;

import com.brandonkamga.lescracks.course.domain.model.CourseMarkdown;
import com.brandonkamga.lescracks.course.domain.model.CourseMarkdown.Section;
import com.brandonkamga.lescracks.shared.exception.BadRequestException;

import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

class CourseMarkdownTest {

    private static final String FILE = """
            # Git, les bases

            ## Mettre de côté

            Le stash range le travail.

            ? Que fait `git stash` ?
            - Rien
            + Il range
            > Le travail n’est pas perdu.

            ## Revenir en arrière
            Avec `git revert`.
            """;

    @Test
    @DisplayName("each « ## » line opens a lesson and the text under it is its body; the course title is ignored")
    void readsLessons() {
        List<Section> sections = CourseMarkdown.read(FILE);

        assertThat(sections).extracting(Section::title).containsExactly("Mettre de côté", "Revenir en arrière");
        assertThat(sections.get(0).body()).startsWith("Le stash range le travail.").contains("? Que fait `git stash` ?").doesNotContain("Revenir");
        assertThat(sections.get(1).body()).isEqualTo("Avec `git revert`.");
    }

    @Test
    @DisplayName("a « ## » line inside a code fence belongs to the lesson, not to a new one")
    void ignoresFencedHeadings() {
        List<Section> sections = CourseMarkdown.read("## Shell\n```bash\n## not a lesson\nls\n```\n\n## Suite\nok");

        assertThat(sections).extracting(Section::title).containsExactly("Shell", "Suite");
        assertThat(sections.get(0).body()).contains("## not a lesson");
    }

    @Test
    @DisplayName("a file with no lesson, loose text before the first lesson, or two lessons of the same title is refused")
    void refusesBadFiles() {
        assertThatThrownBy(() -> CourseMarkdown.read("# Seulement un titre")).isInstanceOf(BadRequestException.class).hasMessageContaining("aucune leçon");
        assertThatThrownBy(() -> CourseMarkdown.read("Du texte perdu\n## Une leçon")).isInstanceOf(BadRequestException.class).hasMessageContaining("avant la première leçon");
        assertThatThrownBy(() -> CourseMarkdown.read("## Stash\na\n## stash \nb")).isInstanceOf(BadRequestException.class).hasMessageContaining("Deux leçons");
    }

    @Test
    @DisplayName("what is written reads back as the same lessons")
    void writeThenRead() {
        List<Section> sections = CourseMarkdown.read(FILE);

        assertThat(CourseMarkdown.read(CourseMarkdown.write("Git, les bases", sections))).isEqualTo(sections);
    }
}
