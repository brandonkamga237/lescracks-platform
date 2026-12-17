package com.brandonkamga.lescracks.exam.api.dto;

import com.brandonkamga.lescracks.exam.domain.model.Step;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.util.List;

public record StepBody(
        @Size(max = 200, message = "Un titre d’étape tient en 200 caractères.") String title,
        int minimumPoints,
        @Size(max = 100, message = "Une étape compte 100 blocs au plus.") List<@NotNull @Valid BlockBody> blocks) {

    static StepBody of(Step step) {
        return new StepBody(step.title(), step.minimumPoints(), step.blocks().stream().map(BlockBody::of).toList());
    }

    Step toModel() {
        return new Step(title, minimumPoints, blocks == null ? List.of() : blocks.stream().map(BlockBody::toModel).toList());
    }
}
