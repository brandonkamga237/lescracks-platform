package com.brandonkamga.lescracks.surprise.domain.model;

import com.brandonkamga.lescracks.shared.exception.BadRequestException;

/** What the team writes about an item. */
public record ItemDetails(String title, String description, String author, ItemKind kind, Long categoryId, Integer pages, String language) {

    public ItemDetails {
        title = title == null ? "" : title.strip();
        description = description == null ? "" : description.strip();
        author = author == null ? "" : author.strip();
        language = language == null || language.isBlank() ? null : language;
        if (title.isEmpty()) throw new BadRequestException("Donne un titre à cette ressource.");
        if (title.length() > 200 || author.length() > 200) throw new BadRequestException("Le titre et l'auteur font 200 caractères au plus.");
        if (description.length() > 2000) throw new BadRequestException("La description fait 2 000 caractères au plus.");
        if (kind == null) throw new BadRequestException("Choisis le type de la ressource.");
        if (pages != null && pages < 1) throw new BadRequestException("Le nombre de pages doit être positif.");
        if (language != null && !language.equals("fr") && !language.equals("en")) throw new BadRequestException("La langue est le français ou l'anglais.");
    }
}
