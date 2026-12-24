package com.brandonkamga.lescracks.surprise.application;

import com.brandonkamga.lescracks.storage.domain.StorageService;

import java.util.List;

/** What a visitor may see. Everything but the status is refused outside the opening hours. */
public interface SurpriseService {

    EventStatus status();

    List<CollectionItem> collection();

    StorageService.StoredObject cover(Long id);

    /** What a member shows to take files, good for a few minutes. Its caller made sure they are signed in. */
    String pass();

    ItemFile file(Long id, String pass);

    CollectionArchive archive(String pass);

    void countDownload(List<Long> ids);
}
