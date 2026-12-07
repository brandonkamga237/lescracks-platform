package com.brandonkamga.lescracks.content.application;

import com.brandonkamga.lescracks.content.domain.model.Tutorial;
import com.brandonkamga.lescracks.shared.paging.PageQuery;
import com.brandonkamga.lescracks.shared.paging.Paged;

/** LesCracks Tutorial episodes: visitors read the published ones, the back office manages them all. */
public interface TutorialService {

    Paged<Tutorial> listPublished(PageQuery page);

    Tutorial requirePublished(Long id);

    Paged<Tutorial> listAll(PageQuery page);

    Tutorial create(TutorialDraft draft);

    Tutorial update(Long id, TutorialDraft draft);

    void delete(Long id);
}
