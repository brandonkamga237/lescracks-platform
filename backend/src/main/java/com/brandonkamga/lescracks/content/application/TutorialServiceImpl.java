package com.brandonkamga.lescracks.content.application;

import com.brandonkamga.lescracks.content.domain.model.Tutorial;
import com.brandonkamga.lescracks.content.domain.model.TutorialSearch;
import com.brandonkamga.lescracks.content.domain.model.TutorialStatus;
import com.brandonkamga.lescracks.content.domain.port.TutorialStore;
import com.brandonkamga.lescracks.engagement.application.EngagementCounts;
import com.brandonkamga.lescracks.engagement.domain.model.Target;
import com.brandonkamga.lescracks.engagement.domain.model.TargetType;
import com.brandonkamga.lescracks.shared.exception.BadRequestException;
import com.brandonkamga.lescracks.shared.exception.NotFoundException;
import com.brandonkamga.lescracks.shared.paging.PageQuery;
import com.brandonkamga.lescracks.shared.paging.Paged;
import com.brandonkamga.lescracks.shared.util.Slugs;
import com.brandonkamga.lescracks.taxonomy.application.TaxonomyService;
import com.brandonkamga.lescracks.taxonomy.domain.model.Category;
import com.brandonkamga.lescracks.taxonomy.domain.model.Tag;

import java.time.Instant;
import java.util.Comparator;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Objects;
import java.util.stream.Collectors;

public class TutorialServiceImpl implements TutorialService {
    private static final int ALL = 10_000;

    private final TutorialStore tutorials;
    private final TaxonomyService taxonomy;
    private final EngagementCounts engagement;

    public TutorialServiceImpl(TutorialStore tutorials, TaxonomyService taxonomy, EngagementCounts engagement) {
        this.tutorials = tutorials;
        this.taxonomy = taxonomy;
        this.engagement = engagement;
    }

    @Override
    public Paged<TutorialView> search(String text, Long categoryId, Long tagId, PageQuery page) {
        String words = text == null || text.isBlank() ? null : text.trim();
        return views(tutorials.search(TutorialSearch.published(words, categoryId, tagId), page));
    }

    @Override
    public TutorialView requirePublished(String slug) {
        return view(tutorials.findBySlug(slug).filter(Tutorial::isPublished)
                .orElseThrow(() -> new NotFoundException("Tutorial", "slug", slug)));
    }

    @Override
    public List<ThemeCount> listThemes() {
        Map<Long, Long> counts = tutorials.countPublishedByCategory();
        Map<Long, Category> themes = taxonomy.findCategories(counts.keySet());
        return counts.entrySet().stream().filter(entry -> themes.containsKey(entry.getKey()))
                .map(entry -> new ThemeCount(themes.get(entry.getKey()), entry.getValue()))
                .sorted(Comparator.comparingLong(ThemeCount::published).reversed().thenComparing(count -> count.theme().getName()))
                .toList();
    }

    @Override
    public List<Tutorial> listPublished() {
        return tutorials.search(TutorialSearch.published(null, null, null), new PageQuery(0, ALL)).items();
    }

    @Override
    public Paged<TutorialView> listAll(PageQuery page) {
        return views(tutorials.search(TutorialSearch.backOffice(), page));
    }

    @Override
    public TutorialView create(TutorialDraft draft) {
        Tutorial tutorial = Tutorial.builder().build();
        apply(tutorial, draft);
        tutorial.setSlug(Slugs.uniqueFrom(tutorial.getTitle(), tutorials::slugTaken));
        return view(tutorials.save(tutorial));
    }

    @Override
    public TutorialView update(Long id, TutorialDraft draft) {
        Tutorial tutorial = tutorials.findById(id).orElseThrow(() -> new NotFoundException("Tutorial", "id", id));
        apply(tutorial, draft);
        return view(tutorials.save(tutorial));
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
        tutorial.setYoutubeUrl(youtubeUrl);
        tutorial.setDurationMinutes(draft.durationMinutes());
        tutorial.setCategoryId(taxonomy.requireCategory(draft.categoryId()).getId());
        tutorial.setTagIds(taxonomy.requireTags(draft.tagIds()).stream().map(Tag::getId).collect(Collectors.toSet()));
        tutorial.setStatus(draft.status() == null ? TutorialStatus.DRAFT : draft.status());
        tutorial.setPublishedAt(publicationDate(draft, tutorial));
        tutorial.setCoverImage(cover(draft.coverImage()));
        tutorial.setUpdatedAt(Instant.now());
    }

    /** The date the admin chose, else the one already shown, else now for a tutorial going live. */
    private static Instant publicationDate(TutorialDraft draft, Tutorial tutorial) {
        if (draft.publishedAt() != null) return draft.publishedAt();
        if (tutorial.getPublishedAt() != null || !tutorial.isPublished()) return tutorial.getPublishedAt();
        return Instant.now();
    }

    /** Two queries for a whole page, however many tutorials it holds. */
    private List<TutorialView> viewsOf(List<Tutorial> found) {
        if (found.isEmpty()) return List.of();
        Map<Long, Category> categories = taxonomy.findCategories(found.stream().map(Tutorial::getCategoryId).collect(Collectors.toSet()));
        Map<Long, Tag> tags = taxonomy.findTags(found.stream().flatMap(tutorial -> tutorial.getTagIds().stream()).collect(Collectors.toSet()));
        return found.stream().map(tutorial -> new TutorialView(tutorial, categories.get(tutorial.getCategoryId()),
                tutorial.getTagIds().stream().map(tags::get).filter(Objects::nonNull).map(Tag::getName).sorted().toList())).toList();
    }

    private Paged<TutorialView> views(Paged<Tutorial> found) {
        return new Paged<>(viewsOf(found.items()), found.page(), found.size(), found.total());
    }

    private TutorialView view(Tutorial tutorial) {
        return viewsOf(List.of(tutorial)).get(0);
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
