package com.brandonkamga.lescracks.surprise.api.dto;

import com.brandonkamga.lescracks.surprise.domain.model.ItemDetails;
import com.brandonkamga.lescracks.surprise.domain.model.ItemKind;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.Size;

public record ItemDetailsRequest(
        @NotBlank(message = "Donne un titre à cette ressource.") @Size(max = 200, message = "Le titre fait 200 caractères au plus.") String title,
        @Size(max = 2000, message = "La description fait 2 000 caractères au plus.") String description,
        @Size(max = 200, message = "L'auteur fait 200 caractères au plus.") String author,
        @NotNull(message = "Choisis le type de la ressource.") ItemKind kind,
        Long categoryId,
        @Positive(message = "Le nombre de pages doit être positif.") Integer pages,
        String language) {

    public ItemDetails toDetails() {
        return new ItemDetails(title, description, author, kind, categoryId, pages, language);
    }
}
