package com.brandonkamga.lescracks.exam.api.dto;

import com.brandonkamga.lescracks.exam.domain.model.Presentation;

import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

import java.util.List;

public record PresentationBody(
        @Size(max = 4000, message = "Le résumé tient en 4 000 caractères.") String summary,
        @Size(max = 20, message = "Liste 20 compétences au plus.")
        List<@NotNull @Size(max = 200, message = "Une compétence tient en 200 caractères.") String> skills,
        @Size(max = 8000, message = "Les prérequis tiennent en 8 000 caractères.") String prerequisites,
        @Size(max = 8000, message = "Les références tiennent en 8 000 caractères.") String references,
        @Size(max = 4000, message = "L’environnement tient en 4 000 caractères.") String environment,
        @Size(max = 2000, message = "La vérification du poste tient en 2 000 caractères.") String setupCheck,
        @Size(max = 1000, message = "L’adresse de la couverture est trop longue.")
        @Pattern(regexp = "|/api/files/\\S+", message = "La couverture est une image envoyée sur la plateforme.")
        String cover) {

    static PresentationBody of(Presentation presentation) {
        return new PresentationBody(presentation.summary(), presentation.skills(), presentation.prerequisites(),
                presentation.references(), presentation.environment(), presentation.setupCheck(), presentation.cover());
    }

    Presentation toModel() {
        return new Presentation(summary, skills, prerequisites, references, environment, setupCheck, cover);
    }
}
