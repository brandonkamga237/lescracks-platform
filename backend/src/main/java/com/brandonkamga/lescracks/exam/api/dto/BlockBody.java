package com.brandonkamga.lescracks.exam.api.dto;

import com.brandonkamga.lescracks.exam.domain.model.Block;
import com.brandonkamga.lescracks.exam.domain.model.BlockType;

import jakarta.validation.Valid;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.util.List;

public record BlockBody(
        @NotBlank(message = "Un bloc n’a pas d’identifiant.") @Size(max = 40) String id,
        @NotNull(message = "Un bloc n’a pas de type.") BlockType type,
        @Size(max = 20000, message = "Un énoncé tient en 20 000 caractères.") String prompt,
        @Min(value = 0, message = "Les points ne peuvent pas être négatifs.")
        @Max(value = 1000, message = "Un bloc vaut 1 000 points au plus.") int points,
        @Size(max = 100, message = "Un bloc compte 100 propositions au plus.")
        List<@NotNull @Size(max = 2000, message = "Une proposition tient en 2 000 caractères.") String> options,
        @Size(max = 100) List<@NotNull Integer> correct,
        @Size(max = 100, message = "Une clé de réponse tient en 100 caractères.") String answerKey,
        @Size(max = 40) String language,
        @Size(max = 10, message = "Un éditeur ouvre 10 fichiers au plus.") List<@NotNull @Valid CodeFileBody> files,
        boolean pasteBlocked) {

    static BlockBody of(Block block) {
        return new BlockBody(block.id(), block.type(), block.prompt(), block.points(), block.options(), block.correct(),
                block.answerKey(), block.language(), block.files().stream().map(CodeFileBody::of).toList(),
                block.pasteBlocked());
    }

    Block toModel() {
        return new Block(id, type, prompt, points, options, correct, answerKey, language,
                files == null ? List.of() : files.stream().map(CodeFileBody::toModel).toList(), pasteBlocked);
    }
}
