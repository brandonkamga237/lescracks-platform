package com.brandonkamga.lescracks.exam.application;

import com.brandonkamga.lescracks.exam.application.ExamListing.Facet;
import com.brandonkamga.lescracks.exam.domain.model.Exam;
import com.brandonkamga.lescracks.exam.domain.model.ExamSearch;
import com.brandonkamga.lescracks.exam.domain.model.PublishedExam;
import com.brandonkamga.lescracks.exam.domain.port.ExamAttemptStore;
import com.brandonkamga.lescracks.exam.domain.port.ExamStore;
import com.brandonkamga.lescracks.shared.exception.NotFoundException;
import com.brandonkamga.lescracks.shared.paging.PageQuery;
import com.brandonkamga.lescracks.shared.paging.Paged;
import com.brandonkamga.lescracks.taxonomy.application.TaxonomyService;
import com.brandonkamga.lescracks.taxonomy.domain.model.Category;
import com.brandonkamga.lescracks.taxonomy.domain.model.Tag;

import java.util.Comparator;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.function.Function;
import java.util.stream.Collectors;

public class ExamCatalogServiceImpl implements ExamCatalogService {

    private final ExamStore exams;
    private final ExamAttemptStore attempts;
    private final TaxonomyService taxonomy;

    public ExamCatalogServiceImpl(ExamStore exams, ExamAttemptStore attempts, TaxonomyService taxonomy) {
        this.exams = exams;
        this.attempts = attempts;
        this.taxonomy = taxonomy;
    }

    @Override
    public ExamListing searchExams(Long categoryId, Long tagId, PageQuery page) {
        Paged<PublishedExam> found = exams.searchPublished(new ExamSearch(categoryId, tagId), page);
        Map<Long, Category> themes = taxonomy.findCategories(found.items().stream().map(open -> open.exam().getCategoryId())
                .filter(id -> id != null).collect(Collectors.toSet()));
        Map<Long, Tag> tags = taxonomy.findTags(found.items().stream().flatMap(open -> open.exam().getTagIds().stream()).collect(Collectors.toSet()));
        Map<Long, Long> participants = attempts.countParticipants(found.items().stream().map(open -> open.exam().getId()).toList());
        Paged<ExamCard> cards = found.map(open -> new ExamCard(open, themeName(themes, open.exam()), tagNames(tags, open.exam()),
                participants.getOrDefault(open.exam().getId(), 0L)));
        Map<Long, Long> byTheme = exams.countPublishedByCategory();
        Map<Long, Long> byTag = exams.countPublishedByTag();
        return new ExamListing(cards,
                facets(byTheme, taxonomy.findCategories(byTheme.keySet()), Category::getName, Category::getSlug),
                facets(byTag, taxonomy.findTags(byTag.keySet()), Tag::getName, tag -> null));
    }

    @Override
    public ExamPage requireExam(String slug) {
        PublishedExam open = exams.findPublishedBySlug(slug).orElseThrow(() -> new NotFoundException("Examen", "slug", slug));
        Long category = open.exam().getCategoryId();
        return new ExamPage(open, themeName(taxonomy.findCategories(category == null ? Set.of() : Set.of(category)), open.exam()),
                tagNames(taxonomy.findTags(open.exam().getTagIds()), open.exam()),
                attempts.countParticipants(Set.of(open.exam().getId())).getOrDefault(open.exam().getId(), 0L));
    }

    private static String themeName(Map<Long, Category> themes, Exam exam) {
        Category theme = exam.getCategoryId() == null ? null : themes.get(exam.getCategoryId());
        return theme == null ? null : theme.getName();
    }

    private static List<String> tagNames(Map<Long, Tag> tags, Exam exam) {
        return exam.getTagIds().stream().map(tags::get).filter(tag -> tag != null).map(Tag::getName)
                .sorted(String.CASE_INSENSITIVE_ORDER).toList();
    }

    private static <T> List<Facet> facets(Map<Long, Long> counts, Map<Long, T> named, Function<T, String> name, Function<T, String> slug) {
        return counts.entrySet().stream().filter(entry -> named.containsKey(entry.getKey()))
                .map(entry -> new Facet(entry.getKey(), name.apply(named.get(entry.getKey())), slug.apply(named.get(entry.getKey())), entry.getValue()))
                .sorted(Comparator.comparingLong(Facet::exams).reversed().thenComparing(Facet::name)).toList();
    }
}
