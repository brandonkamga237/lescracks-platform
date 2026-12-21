package com.brandonkamga.lescracks.mail.infra;

import com.brandonkamga.lescracks.mail.domain.ExamAccessEmail;

import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import static org.assertj.core.api.Assertions.assertThat;

class ExamAccessEmailTemplateTest {

    @Test
    @DisplayName("the email links to the exam page by its address and escapes the name and the title")
    void linksAndEscapes() {
        var template = new ExamAccessEmailTemplate(new EmailLayout("https://lescracks.com"));

        var rendered = template.render(new ExamAccessEmail("awa@example.com", "<Awa>", "Les <fichiers> sous Linux", "les-fichiers-sous-linux"));

        assertThat(rendered.html()).contains("https://lescracks.com/examens/les-fichiers-sous-linux")
                .contains("&lt;Awa&gt;").contains("Les &lt;fichiers&gt; sous Linux").doesNotContain("<Awa>").doesNotContain("<fichiers>");
        assertThat(rendered.text()).contains("https://lescracks.com/examens/les-fichiers-sous-linux");
        assertThat(rendered.subject()).contains("Les <fichiers> sous Linux");
    }
}
