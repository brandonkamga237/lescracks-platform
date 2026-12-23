package com.brandonkamga.lescracks.exam.application;

import com.brandonkamga.lescracks.exam.domain.model.Exam;
import com.brandonkamga.lescracks.exam.domain.model.ExamSummary;
import com.brandonkamga.lescracks.exam.domain.model.ExamVersion;
import com.brandonkamga.lescracks.exam.domain.port.ExamStore;
import com.brandonkamga.lescracks.shared.exception.ConflictException;
import com.brandonkamga.lescracks.shared.exception.NotFoundException;
import com.brandonkamga.lescracks.shared.util.Slugs;
import com.brandonkamga.lescracks.taxonomy.application.TaxonomyService;
import com.brandonkamga.lescracks.taxonomy.domain.model.Tag;

import java.time.Clock;
import java.time.Instant;
import java.util.Collection;
import java.util.List;
import java.util.Set;
import java.util.stream.Collectors;

public class ExamAuthoringServiceImpl implements ExamAuthoringService {

    private final ExamStore exams;
    private final TaxonomyService taxonomy;
    private final Clock clock;

    public ExamAuthoringServiceImpl(ExamStore exams, TaxonomyService taxonomy, Clock clock) {
        this.exams = exams;
        this.taxonomy = taxonomy;
        this.clock = clock;
    }

    @Override
    public List<ExamSummary> list() {
        return exams.list();
    }

    @Override
    public ExamDetail require(Long id) {
        Exam exam = exam(id);
        ExamVersion published = exams.findLatestPublished(id).orElse(null);
        ExamVersion shown = exams.findDraft(id).orElse(published);
        return new ExamDetail(exam, shown, published == null ? null : published.getNumber());
    }

    @Override
    public ExamDetail create(String title) {
        Instant now = clock.instant();
        String cleaned = Exam.requireTitle(title);
        // A title of symbols only would leave no address.
        String base = Slugs.from(cleaned).isEmpty() ? "examen" : cleaned;
        Exam exam = exams.save(Exam.builder()
                .slug(Slugs.uniqueFrom(base, exams::slugTaken))
                .title(cleaned)
                .createdAt(now)
                .updatedAt(now)
                .build());
        ExamVersion draft = exams.saveVersion(ExamVersion.draft(exam.getId(), 1, now));
        return new ExamDetail(exam, draft, null);
    }

    @Override
    public ExamDetail save(Long id, ExamDraft changes) {
        Instant now = clock.instant();
        Exam exam = exam(id);
        exam.rename(changes.title(), now);
        Integer published = exams.findLatestPublished(id).map(ExamVersion::getNumber).orElse(null);
        ExamVersion draft = exams.findDraft(id)
                .orElseGet(() -> ExamVersion.draft(id, published == null ? 1 : published + 1, now));
        draft.write(changes.presentation(), changes.rules(), changes.content(), now);
        return new ExamDetail(exams.save(exam), exams.saveVersion(draft), published);
    }

    @Override
    public ExamDetail publish(Long id) {
        Exam exam = exam(id);
        ExamVersion draft = exams.findDraft(id)
                .orElseThrow(() -> new ConflictException("Il n’y a aucune modification à publier."));
        draft.publish(clock.instant());
        ExamVersion published = exams.saveVersion(draft);
        return new ExamDetail(exam, published, published.getNumber());
    }

    @Override
    public ExamDetail classify(Long id, Long categoryId, Collection<Long> tagIds) {
        Exam exam = exam(id);
        Long theme = categoryId == null ? null : taxonomy.requireCategory(categoryId).getId();
        Set<Long> tags = taxonomy.requireTags(tagIds == null ? List.of() : tagIds).stream().map(Tag::getId).collect(Collectors.toSet());
        exam.classify(theme, tags, clock.instant());
        exams.save(exam);
        return require(id);
    }

    @Override
    public ExamDetail retire(Long id) {
        Exam exam = exam(id);
        if (exams.findLatestPublished(id).isEmpty()) throw new ConflictException("Cet examen n’est pas en ligne.");
        exam.retire(clock.instant());
        exams.save(exam);
        return require(id);
    }

    @Override
    public ExamDetail reopen(Long id) {
        Exam exam = exam(id);
        exam.reopen();
        exams.save(exam);
        return require(id);
    }

    @Override
    public void delete(Long id) {
        exam(id);
        if (exams.findLatestPublished(id).isPresent()) {
            throw new ConflictException("Un examen publié ne se supprime pas.");
        }
        exams.delete(id);
    }

    private Exam exam(Long id) {
        return exams.findById(id).orElseThrow(() -> new NotFoundException("Examen", "id", id));
    }
}
