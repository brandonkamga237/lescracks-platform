package com.brandonkamga.lescracks.content.application;

import com.brandonkamga.lescracks.content.domain.model.Tutorial;
import com.brandonkamga.lescracks.shared.paging.PageQuery;
import com.brandonkamga.lescracks.shared.paging.Paged;

import java.util.List;

/** LesCracks Tutorial episodes: visitors read the published ones, the back office manages them all. */
public interface TutorialService {

    Paged<TutorialView> search(String text, Long categoryId, Long tagId, PageQuery page);

    TutorialView requirePublished(String slug);

    /** Themes holding published tutorials, the fullest first. */
    List<ThemeCount> listThemes();

    /** Every published tutorial, for the sitemap and the pages crawlers read. */
    List<Tutorial> listPublished();

    Paged<TutorialView> listAll(PageQuery page);

    TutorialView create(TutorialDraft draft);

    TutorialView update(Long id, TutorialDraft draft);

    void delete(Long id);
}
