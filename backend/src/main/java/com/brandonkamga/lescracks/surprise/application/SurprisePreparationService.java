package com.brandonkamga.lescracks.surprise.application;

import com.brandonkamga.lescracks.storage.domain.LargeUpload;
import com.brandonkamga.lescracks.storage.domain.StorageService;
import com.brandonkamga.lescracks.storage.domain.Upload;
import com.brandonkamga.lescracks.surprise.domain.model.ItemDetails;

import java.util.List;

/** What the team does before the day: fill the collection, order it, and look at it. Nothing here opens the event. */
public interface SurprisePreparationService {

    List<CollectionItem> list();

    CollectionItem add(LargeUpload file);

    CollectionItem edit(Long id, ItemDetails details);

    CollectionItem replaceFile(Long id, LargeUpload file);

    CollectionItem changeCover(Long id, Upload image);

    CollectionItem removeCover(Long id);

    CollectionItem publish(Long id, boolean published);

    void reorder(List<Long> ids);

    void remove(Long id);

    /** The items whose file or cover is no longer in the storage. */
    List<Long> listBroken();

    StorageService.StoredObject cover(Long id);

    ItemFile file(Long id);

    CollectionArchive archive();
}
