package com.brandonkamga.lescracks.content.domain.port;

import com.brandonkamga.lescracks.content.domain.model.Tutorial;
import com.brandonkamga.lescracks.content.domain.model.TutorialStatus;
import com.brandonkamga.lescracks.shared.paging.PageQuery;
import com.brandonkamga.lescracks.shared.paging.Paged;

import java.util.Optional;

public interface TutorialStore {

    /** Everything newest created first (the back office), or one status newest published first. */
    Paged<Tutorial> findAll(TutorialStatus status, PageQuery page);

    Optional<Tutorial> findById(Long id);

    boolean slugTaken(String slug);

    Tutorial save(Tutorial tutorial);

    void delete(Long id);
}
