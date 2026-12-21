package com.brandonkamga.lescracks.mail.infra;

import com.brandonkamga.lescracks.mail.domain.ExamResultEmail;

import org.springframework.stereotype.Component;

import java.time.format.DateTimeFormatter;
import java.util.Locale;

@Component
public class ExamResultEmailTemplate implements EmailTemplate<ExamResultEmail> {

    private static final DateTimeFormatter DAY = DateTimeFormatter.ofPattern("d MMMM yyyy", Locale.FRENCH);

    private final EmailLayout layout;

    public ExamResultEmailTemplate(EmailLayout layout) {
        this.layout = layout;
    }

    @Override
    public Class<ExamResultEmail> type() {
        return ExamResultEmail.class;
    }

    @Override
    public RenderedEmail render(ExamResultEmail email) {
        String link = layout.url("/examens/" + email.examSlug() + "/epreuve");
        String name = email.firstName() == null ? "" : email.firstName().trim();
        String greeting = name.isEmpty() ? "Bonjour," : "Bonjour " + layout.escapeHtml(name) + ",";
        String title = layout.escapeHtml(email.examTitle());
        String outcome = email.passed()
                ? "Ton résultat à l’examen « " + title + " » est publié, et tu l’as réussi. Félicitations."
                : "Ton résultat à l’examen « " + title + " » est publié. Cette fois, il ne suffit pas pour le réussir.";
        String next = email.passed() || email.nextAttempt() == null ? ""
                : layout.paragraph("Tu pourras retenter l’examen à partir du " + DAY.format(email.nextAttempt()) + ", avec un autre sujet. Ton compte rendu indique les étapes à revoir.");
        String body = layout.heading(email.passed() ? "Tu as réussi l’examen" : "Ton résultat est publié")
                + layout.paragraph(greeting)
                + layout.paragraph(outcome)
                + next
                + layout.button("Voir mon résultat", link)
                + layout.fallbackLink("Si le bouton ne fonctionne pas, ouvre ce lien :", link);
        return layout.email("Ton résultat à l’examen « " + email.examTitle() + " » est publié", "Ton résultat est publié", body,
                "Tu reçois cet email parce que tu as passé un examen LesCracks.");
    }
}
