package com.brandonkamga.lescracks.content.domain.port;

import com.brandonkamga.lescracks.content.domain.model.Tutorial;
import com.brandonkamga.lescracks.content.domain.model.TutorialSearch;
import com.brandonkamga.lescracks.shared.paging.PageQuery;
import com.brandonkamga.lescracks.shared.paging.Paged;

import java.util.Map;
import java.util.Optional;

public interface TutorialStore {

    /** Newest first; tags come in one more query for the whole page. */
    Paged<Tutorial> search(TutorialSearch search, PageQuery page);

    Optional<Tutorial> findById(Long id);

    Optional<Tutorial> findBySlug(String slug);

    /** Published tutorials per theme, keyed by category id. */
    Map<Long, Long> countPublishedByCategory();

    boolean slugTaken(String slug);

    Tutorial save(Tutorial tutorial);

    void delete(Long id);
}
