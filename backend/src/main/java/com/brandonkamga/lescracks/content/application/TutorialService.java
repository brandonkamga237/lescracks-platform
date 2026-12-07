package com.brandonkamga.lescracks.content.application;

import com.brandonkamga.lescracks.shared.paging.PageQuery;
import com.brandonkamga.lescracks.shared.paging.Paged;

/** LesCracks Tutorial episodes: visitors read the published ones, the back office manages them all. */
public interface TutorialService {

    Paged<TutorialView> listPublished(PageQuery page);

    TutorialView requirePublished(Long id);

    Paged<TutorialView> listAll(PageQuery page);

    TutorialView create(TutorialDraft draft);

    TutorialView update(Long id, TutorialDraft draft);

    void delete(Long id);
}
