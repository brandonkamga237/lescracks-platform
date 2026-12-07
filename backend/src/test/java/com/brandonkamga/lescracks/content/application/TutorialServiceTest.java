package com.brandonkamga.lescracks.content.application;

import com.brandonkamga.lescracks.content.domain.model.Tutorial;
import com.brandonkamga.lescracks.content.domain.model.TutorialStatus;
import com.brandonkamga.lescracks.engagement.domain.model.Target;
import com.brandonkamga.lescracks.engagement.domain.model.TargetType;
import com.brandonkamga.lescracks.shared.exception.BadRequestException;
import com.brandonkamga.lescracks.shared.exception.NotFoundException;
import com.brandonkamga.lescracks.shared.paging.PageQuery;

import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

class TutorialServiceTest {

    private final InMemoryContent.Tutorials tutorials = new InMemoryContent.Tutorials();
    private final InMemoryContent.Engagement engagement = new InMemoryContent.Engagement();
    private final TutorialService service = new TutorialServiceImpl(tutorials, engagement);

    private TutorialDraft draft(String youtubeUrl, TutorialStatus status, String cover) {
        return new TutorialDraft("  Épisode 1 ", "Une conversation", "  ", youtubeUrl, 42, null, status, cover);
    }

    @Test
    @DisplayName("an episode is stored trimmed, a blank guest as none, and a draft by default")
    void createsAnEpisode() {
        Tutorial created = service.create(draft(" https://youtu.be/abc ", null, null));

        Tutorial stored = tutorials.stored(created.getId());
        assertThat(stored.getTitle()).isEqualTo("Épisode 1");
        assertThat(stored.getYoutubeUrl()).isEqualTo("https://youtu.be/abc");
        assertThat(stored.getGuest()).isNull();
        assertThat(stored.getStatus()).isEqualTo(TutorialStatus.DRAFT);
    }

    @Test
    @DisplayName("only a YouTube link is accepted, and only a cover uploaded to the platform")
    void refusesForeignLinks() {
        assertThatThrownBy(() -> service.create(draft("https://vimeo.com/1", null, null))).isInstanceOf(BadRequestException.class);
        assertThatThrownBy(() -> service.create(draft("https://youtu.be/abc", null, "https://elsewhere/x.png")))
                .isInstanceOf(BadRequestException.class);
        assertThat(service.listAll(new PageQuery(0, 10)).total()).isZero();
    }

    @Test
    @DisplayName("an unpublished episode is a 404 for visitors")
    void hidesDrafts() {
        Tutorial draft = service.create(draft("https://youtu.be/abc", TutorialStatus.DRAFT, null));
        Tutorial live = service.create(draft("https://youtu.be/def", TutorialStatus.PUBLISHED, "/api/files/x.png"));

        assertThatThrownBy(() -> service.requirePublished(draft.getId())).isInstanceOf(NotFoundException.class);
        assertThat(service.requirePublished(live.getId()).getCoverImage()).isEqualTo("/api/files/x.png");
    }

    @Test
    @DisplayName("deleting an episode drops its audience too")
    void deleteForgetsTheAudience() {
        Tutorial tutorial = service.create(draft("https://youtu.be/abc", TutorialStatus.PUBLISHED, null));

        service.delete(tutorial.getId());

        assertThat(tutorials.findById(tutorial.getId())).isEmpty();
        assertThat(engagement.forgotten).containsExactly(new Target(TargetType.TUTORIAL, tutorial.getId()));
    }
}
