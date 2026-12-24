package com.brandonkamga.lescracks.surprise.domain.port;

import com.brandonkamga.lescracks.surprise.domain.model.SurpriseItem;

import java.util.Collection;
import java.util.List;
import java.util.Optional;

public interface SurpriseItemStore {

    /** In the order they are shown. */
    List<SurpriseItem> list();

    List<SurpriseItem> listPublished();

    Optional<SurpriseItem> find(Long id);

    /** Adds a new item at the end of the collection. */
    SurpriseItem add(SurpriseItem item);

    void update(SurpriseItem item);

    void delete(Long id);

    /** The given items take the first places, in this order; one it does not name keeps its rank after them. */
    void reorder(List<Long> ids);

    void countDownload(Collection<Long> ids);
}
