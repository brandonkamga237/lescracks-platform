package com.brandonkamga.lescracks.surprise.api.dto;

import com.brandonkamga.lescracks.surprise.application.CollectionItem;
import com.brandonkamga.lescracks.surprise.domain.model.ItemKind;

import java.time.Instant;

public record PreparedItemResponse(Long id, String title, String description, String author, ItemKind kind, Long categoryId, String domain,
                                   Integer pages, String language, String format, long size, boolean cover, boolean published,
                                   long downloads, Instant updatedAt) {

    public static PreparedItemResponse of(CollectionItem given) {
        var item = given.item();
        var details = item.details();
        return new PreparedItemResponse(item.id(), details.title(), details.description(), details.author(), details.kind(), details.categoryId(),
                given.domain(), details.pages(), details.language(), item.file().format().name(), item.file().size(), item.coverKey() != null,
                item.published(), item.downloads(), item.updatedAt());
    }
}
