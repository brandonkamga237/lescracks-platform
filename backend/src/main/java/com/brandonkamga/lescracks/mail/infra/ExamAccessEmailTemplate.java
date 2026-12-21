package com.brandonkamga.lescracks.mail.infra;

import com.brandonkamga.lescracks.mail.domain.ExamAccessEmail;

import org.springframework.stereotype.Component;

@Component
public class ExamAccessEmailTemplate implements EmailTemplate<ExamAccessEmail> {

    private final EmailLayout layout;

    public ExamAccessEmailTemplate(EmailLayout layout) {
        this.layout = layout;
    }

    @Override
    public Class<ExamAccessEmail> type() {
        return ExamAccessEmail.class;
    }

    @Override
    public RenderedEmail render(ExamAccessEmail email) {
        String link = layout.url("/examens/" + email.examSlug());
        String name = email.firstName() == null ? "" : email.firstName().trim();
        String greeting = name.isEmpty() ? "Bonjour," : "Bonjour " + layout.escapeHtml(name) + ",";
        String title = layout.escapeHtml(email.examTitle());
        String body = layout.heading("Ton accès à l’examen est ouvert")
                + layout.paragraph(greeting)
                + layout.paragraph("Ton inscription à l’examen « " + title + " » est validée : tu peux le passer quand tu es prêt.")
                + layout.paragraph("Avant de commencer, relis la page de l’examen : ce qu’il demande, comment préparer ton poste et les règles. Le chronomètre part quand tu démarres, et ne s’arrête plus.")
                + layout.button("Ouvrir la page de l’examen", link)
                + layout.fallbackLink("Si le bouton ne fonctionne pas, ouvre ce lien :", link);
        return layout.email("Ton accès à l’examen « " + email.examTitle() + " » est ouvert", "Tu peux passer l’examen", body,
                "Tu reçois cet email parce que tu t’es inscrit à un examen LesCracks.");
    }
}
