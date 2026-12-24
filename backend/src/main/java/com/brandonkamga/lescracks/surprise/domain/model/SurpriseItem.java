package com.brandonkamga.lescracks.surprise.domain.model;

import com.brandonkamga.lescracks.shared.exception.BadRequestException;

import java.time.Instant;

/** One thing given on the day of the event. It is prepared unseen, then published into the collection. */
public record SurpriseItem(Long id, ItemDetails details, String coverKey, GivenFile file, int position, boolean published,
                           long downloads, Instant createdAt, Instant updatedAt) {

    /** A new item is named after its file until someone writes better. */
    public static SurpriseItem from(String fileName, GivenFile file, Instant now) {
        return new SurpriseItem(null, new ItemDetails(titleFrom(fileName), "", "", ItemKind.BOOK, null, null, null),
                null, file, 0, false, 0, now, now);
    }

    public SurpriseItem edited(ItemDetails changed, Instant now) {
        if (published && changed.categoryId() == null) throw new BadRequestException("Une ressource publiée doit garder un domaine.");
        return new SurpriseItem(id, changed, coverKey, file, position, published, downloads, createdAt, now);
    }

    public SurpriseItem withFile(GivenFile replaced, Instant now) {
        return new SurpriseItem(id, details, coverKey, replaced, position, published, downloads, createdAt, now);
    }

    public SurpriseItem withCover(String key, Instant now) {
        return new SurpriseItem(id, details, key, file, position, published, downloads, createdAt, now);
    }

    public SurpriseItem shown(boolean visible, Instant now) {
        if (visible && details.categoryId() == null) throw new BadRequestException("Choisis un domaine pour « " + details.title() + " » avant de la publier.");
        return new SurpriseItem(id, details, coverKey, file, position, visible, downloads, createdAt, now);
    }

    private static String titleFrom(String fileName) {
        String name = fileName == null ? "" : fileName.replace('\\', '/');
        name = name.substring(name.lastIndexOf('/') + 1);
        int dot = name.lastIndexOf('.');
        String title = (dot > 0 ? name.substring(0, dot) : name).replaceAll("[_\\s]+", " ").strip();
        if (title.isEmpty()) return "Sans titre";
        return title.length() > 200 ? title.substring(0, 200).strip() : title;
    }
}
