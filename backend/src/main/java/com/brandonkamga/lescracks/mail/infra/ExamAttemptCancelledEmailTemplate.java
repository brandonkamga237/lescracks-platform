package com.brandonkamga.lescracks.mail.infra;

import com.brandonkamga.lescracks.mail.domain.ExamAttemptCancelledEmail;

import org.springframework.stereotype.Component;

@Component
public class ExamAttemptCancelledEmailTemplate implements EmailTemplate<ExamAttemptCancelledEmail> {

    private final EmailLayout layout;

    public ExamAttemptCancelledEmailTemplate(EmailLayout layout) {
        this.layout = layout;
    }

    @Override
    public Class<ExamAttemptCancelledEmail> type() {
        return ExamAttemptCancelledEmail.class;
    }

    @Override
    public RenderedEmail render(ExamAttemptCancelledEmail email) {
        String link = layout.url("/examens/" + email.examSlug());
        String name = email.firstName() == null ? "" : email.firstName().trim();
        String greeting = name.isEmpty() ? "Bonjour," : "Bonjour " + layout.escapeHtml(name) + ",";
        String title = layout.escapeHtml(email.examTitle());
        String body = layout.heading("Ta tentative est annulée, elle ne compte pas")
                + layout.paragraph(greeting)
                + layout.paragraph("Un problème de notre côté a touché ta tentative à l’examen « " + title + " », et nous l’avons annulée. Elle ne compte pas parmi tes tentatives.")
                + layout.paragraph("Tu peux recommencer dès maintenant, au moment qui te convient, avec toute la durée prévue. Nous sommes désolés pour le temps que cela t’a pris.")
                + layout.button("Ouvrir la page de l’examen", link)
                + layout.fallbackLink("Si le bouton ne fonctionne pas, ouvre ce lien :", link);
        return layout.email("Ta tentative à l’examen « " + email.examTitle() + " » est annulée", "Elle ne compte pas, tu peux recommencer", body,
                "Tu reçois cet email parce que tu as passé un examen LesCracks.");
    }
}
