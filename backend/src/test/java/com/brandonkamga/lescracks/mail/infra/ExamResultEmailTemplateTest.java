package com.brandonkamga.lescracks.mail.infra;

import com.brandonkamga.lescracks.mail.domain.ExamResultEmail;

import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import java.time.LocalDate;

import static org.assertj.core.api.Assertions.assertThat;

class ExamResultEmailTemplateTest {

    private final ExamResultEmailTemplate template = new ExamResultEmailTemplate(new EmailLayout("https://lescracks.com"));

    @Test
    @DisplayName("a success links to the result and escapes the name and the title")
    void passed() {
        var rendered = template.render(new ExamResultEmail("awa@example.com", "<Awa>", "Les <fichiers>", "les-fichiers", true, null));

        assertThat(rendered.html()).contains("https://lescracks.com/examens/les-fichiers/epreuve").contains("&lt;Awa&gt;").contains("Les &lt;fichiers&gt;")
                .contains("réussi").doesNotContain("<Awa>").doesNotContain("retenter");
        assertThat(rendered.text()).contains("https://lescracks.com/examens/les-fichiers/epreuve");
    }

    @Test
    @DisplayName("a failure says on which day the next attempt opens")
    void failed() {
        var rendered = template.render(new ExamResultEmail("awa@example.com", "Awa", "Linux", "linux", false, LocalDate.of(2027, 1, 4)));

        assertThat(rendered.html()).contains("4 janvier 2027").contains("retenter");
    }
}
