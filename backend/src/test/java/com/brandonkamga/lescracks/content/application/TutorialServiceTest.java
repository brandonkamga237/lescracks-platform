package com.brandonkamga.lescracks.content.application;

import com.brandonkamga.lescracks.content.domain.model.Tutorial;
import com.brandonkamga.lescracks.content.domain.model.TutorialStatus;
import com.brandonkamga.lescracks.engagement.domain.model.Target;
import com.brandonkamga.lescracks.engagement.domain.model.TargetType;
import com.brandonkamga.lescracks.shared.exception.BadRequestException;
import com.brandonkamga.lescracks.shared.exception.NotFoundException;
import com.brandonkamga.lescracks.shared.paging.PageQuery;
import com.brandonkamga.lescracks.support.InMemoryTaxonomy;
import com.brandonkamga.lescracks.taxonomy.domain.model.Category;
import com.brandonkamga.lescracks.taxonomy.domain.model.Tag;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.assertj.core.api.Assertions.tuple;

class TutorialServiceTest {

    private final InMemoryContent.Tutorials tutorials = new InMemoryContent.Tutorials();
    private final InMemoryContent.Engagement engagement = new InMemoryContent.Engagement();
    private final InMemoryTaxonomy taxonomy = new InMemoryTaxonomy();
    private final TutorialService service = new TutorialServiceImpl(tutorials, taxonomy.service, engagement);
    private Category devops;
    private Tag docker;

    @BeforeEach
    void setUp() {
        devops = taxonomy.theme("DevOps");
        docker = taxonomy.tag("Docker");
    }

    private TutorialDraft draft(String youtubeUrl, TutorialStatus status, String cover) {
        return new TutorialDraft("  Tutoriel 1 ", "Pas à pas", devops.getId(), List.of(docker.getId()), youtubeUrl, 42, null, status, cover);
    }

    private Tutorial create(TutorialDraft draft) {
        return service.create(draft).tutorial();
    }

    @Test
    @DisplayName("a tutorial is filed under its theme and tags, at an address made from its title")
    void filesATutorial() {
        TutorialView created = service.create(draft("https://youtu.be/abc", TutorialStatus.PUBLISHED, null));

        Tutorial stored = tutorials.stored(created.tutorial().getId());
        assertThat(stored.path()).isEqualTo("/tutoriels/tutoriel-1");
        assertThat(stored.getCategoryId()).isEqualTo(devops.getId());
        assertThat(stored.getTagIds()).containsExactly(docker.getId());
        assertThat(created.category().getName()).isEqualTo("DevOps");
        assertThat(created.tags()).containsExactly("Docker");
        assertThat(stored.getPublishedAt()).isNotNull();
    }

    @Test
    @DisplayName("a second tutorial of the same title gets its own address, and a new title keeps the first one")
    void keepsAddresses() {
        Tutorial first = create(draft("https://youtu.be/abc", null, null));
        Tutorial second = create(draft("https://youtu.be/def", null, null));

        service.update(first.getId(), new TutorialDraft("Autre titre", "Pas à pas", devops.getId(), List.of(), "https://youtu.be/abc",
                null, null, null, null));

        assertThat(second.getSlug()).isEqualTo("tutoriel-1-2");
        assertThat(tutorials.stored(first.getId()).getSlug()).isEqualTo("tutoriel-1");
        assertThat(tutorials.stored(first.getId()).getTagIds()).isEmpty();
    }

    @Test
    @DisplayName("a tutorial is stored trimmed, as a draft by default")
    void createsATutorial() {
        Tutorial created = create(draft(" https://youtu.be/abc ", null, null));

        Tutorial stored = tutorials.stored(created.getId());
        assertThat(stored.getTitle()).isEqualTo("Tutoriel 1");
        assertThat(stored.getYoutubeUrl()).isEqualTo("https://youtu.be/abc");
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
    @DisplayName("an unpublished tutorial is a 404 for visitors")
    void hidesDrafts() {
        Tutorial draft = create(draft("https://youtu.be/abc", TutorialStatus.DRAFT, null));
        Tutorial live = create(draft("https://youtu.be/def", TutorialStatus.PUBLISHED, "/api/files/x.png"));

        assertThatThrownBy(() -> service.requirePublished(draft.getSlug())).isInstanceOf(NotFoundException.class);
        assertThat(service.requirePublished(live.getSlug()).tutorial().getCoverImage()).isEqualTo("/api/files/x.png");
    }

    @Test
    @DisplayName("deleting a tutorial drops its audience too")
    void deleteForgetsTheAudience() {
        Tutorial tutorial = create(draft("https://youtu.be/abc", TutorialStatus.PUBLISHED, null));

        service.delete(tutorial.getId());

        assertThat(tutorials.findById(tutorial.getId())).isEmpty();
        assertThat(engagement.forgotten).containsExactly(new Target(TargetType.TUTORIAL, tutorial.getId()));
    }

    @Test
    @DisplayName("visitors narrow the published tutorials by words, theme and tag, and see which themes hold some")
    void narrowsTheCatalogue() {
        Category data = taxonomy.theme("Data");
        create(draft("https://youtu.be/abc", TutorialStatus.PUBLISHED, null));
        create(draft("https://youtu.be/def", TutorialStatus.DRAFT, null));
        service.create(new TutorialDraft("SQL pas à pas", "D", data.getId(), List.of(), "https://youtu.be/ghi",
                null, null, TutorialStatus.PUBLISHED, null));

        PageQuery page = new PageQuery(0, 10);
        assertThat(service.search(null, null, null, page).total()).isEqualTo(2);
        assertThat(service.search("sql", null, null, page).items()).extracting(view -> view.tutorial().getTitle())
                .containsExactly("SQL pas à pas");
        assertThat(service.search(null, devops.getId(), docker.getId(), page).total()).isEqualTo(1);
        assertThat(service.listThemes()).extracting(count -> count.theme().getName(), ThemeCount::published)
                .containsExactly(tuple("Data", 1L), tuple("DevOps", 1L));
    }
}
