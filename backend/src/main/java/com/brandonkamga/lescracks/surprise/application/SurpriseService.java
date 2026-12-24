package com.brandonkamga.lescracks.surprise.application;

import com.brandonkamga.lescracks.storage.domain.StorageService;

import java.util.List;

/** What a visitor may see. Everything but the status is refused outside the opening hours. */
public interface SurpriseService {

    EventStatus status();

    List<CollectionItem> collection();

    StorageService.StoredObject cover(Long id);

    ItemFile file(Long id);

    CollectionArchive archive();

    void countDownload(List<Long> ids);
}
