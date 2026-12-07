package com.brandonkamga.lescracks.content.application;

import com.brandonkamga.lescracks.content.domain.model.Tutorial;
import com.brandonkamga.lescracks.content.domain.model.TutorialStatus;
import com.brandonkamga.lescracks.content.domain.port.TutorialStore;
import com.brandonkamga.lescracks.engagement.application.EngagementCounts;
import com.brandonkamga.lescracks.engagement.domain.model.Target;
import com.brandonkamga.lescracks.engagement.domain.model.TargetType;
import com.brandonkamga.lescracks.shared.exception.BadRequestException;
import com.brandonkamga.lescracks.shared.exception.NotFoundException;
import com.brandonkamga.lescracks.shared.paging.PageQuery;
import com.brandonkamga.lescracks.shared.paging.Paged;

import java.time.Instant;
import java.util.Locale;

public class TutorialServiceImpl implements TutorialService {
    private final TutorialStore tutorials;
    private final EngagementCounts engagement;

    public TutorialServiceImpl(TutorialStore tutorials, EngagementCounts engagement) {
        this.tutorials = tutorials;
        this.engagement = engagement;
    }

    @Override
    public Paged<Tutorial> listPublished(PageQuery page) {
        return tutorials.findAll(TutorialStatus.PUBLISHED, page);
    }

    @Override
    public Tutorial requirePublished(Long id) {
        return tutorials.findById(id).filter(Tutorial::isPublished).orElseThrow(() -> new NotFoundException("Tutorial", "id", id));
    }

    @Override
    public Paged<Tutorial> listAll(PageQuery page) {
        return tutorials.findAll(null, page);
    }

    @Override
    public Tutorial create(TutorialDraft draft) {
        Tutorial tutorial = Tutorial.builder().build();
        apply(tutorial, draft);
        return tutorials.save(tutorial);
    }

    @Override
    public Tutorial update(Long id, TutorialDraft draft) {
        Tutorial tutorial = tutorials.findById(id).orElseThrow(() -> new NotFoundException("Tutorial", "id", id));
        apply(tutorial, draft);
        return tutorials.save(tutorial);
    }

    @Override
    public void delete(Long id) {
        tutorials.findById(id).orElseThrow(() -> new NotFoundException("Tutorial", "id", id));
        tutorials.delete(id);
        engagement.forget(new Target(TargetType.TUTORIAL, id));
    }

    private void apply(Tutorial tutorial, TutorialDraft draft) {
        String youtubeUrl = draft.youtubeUrl().trim();
        String lower = youtubeUrl.toLowerCase(Locale.ROOT);
        if (!lower.contains("youtube.com/") && !lower.contains("youtu.be/")) {
            throw new BadRequestException("Le lien doit pointer vers une vidéo YouTube (youtube.com ou youtu.be).");
        }
        tutorial.setTitle(draft.title().trim());
        tutorial.setDescription(draft.description().trim());
        tutorial.setGuest(draft.guest() == null || draft.guest().isBlank() ? null : draft.guest().trim());
        tutorial.setYoutubeUrl(youtubeUrl);
        tutorial.setDurationMinutes(draft.durationMinutes());
        tutorial.setPublishedAt(draft.publishedAt());
        tutorial.setStatus(draft.status() == null ? TutorialStatus.DRAFT : draft.status());
        tutorial.setCoverImage(cover(draft.coverImage()));
        tutorial.setUpdatedAt(Instant.now());
    }

    /** Only an image uploaded to the platform: an arbitrary URL would hotlink someone else's server. */
    private static String cover(String coverImage) {
        if (coverImage == null || coverImage.isBlank()) return null;
        String trimmed = coverImage.trim();
        if (!trimmed.startsWith("/api/files/")) {
            throw new BadRequestException("La couverture doit être une image envoyée sur la plateforme.");
        }
        return trimmed;
    }
}
