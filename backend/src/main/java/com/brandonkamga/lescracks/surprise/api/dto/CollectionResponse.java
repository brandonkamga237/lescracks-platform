package com.brandonkamga.lescracks.surprise.api.dto;

import com.brandonkamga.lescracks.surprise.application.CollectionItem;
import com.brandonkamga.lescracks.surprise.domain.model.ItemKind;

import java.util.List;

/** What a visitor discovers: never a storage key, nor the name the file was sent under. */
public record CollectionResponse(List<Item> items) {

    public record Item(Long id, String title, String description, String author, ItemKind kind, String domain, Integer pages,
                       String language, String format, long size, boolean cover) {
    }

    public static CollectionResponse of(List<CollectionItem> collection) {
        return new CollectionResponse(collection.stream().map(given -> {
            var item = given.item();
            var details = item.details();
            return new Item(item.id(), details.title(), details.description(), details.author(), details.kind(), given.domain(), details.pages(),
                    details.language(), item.file().format().name(), item.file().size(), item.coverKey() != null);
        }).toList());
    }
}
