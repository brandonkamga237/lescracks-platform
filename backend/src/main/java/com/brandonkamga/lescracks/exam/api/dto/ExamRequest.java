package com.brandonkamga.lescracks.exam.api.dto;

import com.brandonkamga.lescracks.exam.application.ExamDraft;
import com.brandonkamga.lescracks.exam.domain.model.ExamContent;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.util.List;

public record ExamRequest(
        @NotBlank(message = "Donne un titre à l’examen.") @Size(max = 200, message = "Le titre dépasse 200 caractères.") String title,
        @NotNull @Valid PresentationBody presentation,
        @NotNull @Valid RulesBody rules,
        @NotNull @Size(max = 30, message = "Un examen compte 30 étapes au plus.") List<@NotNull @Valid StepBody> steps) {

    public ExamDraft toDraft() {
        return new ExamDraft(title, presentation.toModel(), rules.toModel(),
                new ExamContent(steps.stream().map(StepBody::toModel).toList()));
    }
}
