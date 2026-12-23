package com.brandonkamga.lescracks.exam.domain.port;

import com.brandonkamga.lescracks.exam.domain.model.Exam;
import com.brandonkamga.lescracks.exam.domain.model.ExamSearch;
import com.brandonkamga.lescracks.exam.domain.model.ExamSummary;
import com.brandonkamga.lescracks.exam.domain.model.ExamVersion;
import com.brandonkamga.lescracks.exam.domain.model.PublishedExam;
import com.brandonkamga.lescracks.shared.paging.PageQuery;
import com.brandonkamga.lescracks.shared.paging.Paged;

import java.time.Instant;
import java.util.Collection;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.Set;

public interface ExamStore {

    /** The most recently touched first. */
    List<ExamSummary> list();

    Optional<Exam> findById(Long id);

    /** Several exams in one query, by id, without their tags; unknown ids are absent. */
    Map<Long, Exam> findAll(Collection<Long> ids);

    boolean slugTaken(String slug);

    Exam save(Exam exam);

    void delete(Long id);

    Optional<ExamVersion> findDraft(Long examId);

    Optional<ExamVersion> findLatestPublished(Long examId);

    /** A version by id, whatever its status: an attempt keeps reading the one it started with. */
    Optional<ExamVersion> findVersion(Long versionId);

    /** The questions of a version set aside because they were wrong. */
    Set<String> withdrawnQuestions(Long versionId);

    void withdrawQuestion(Long versionId, String blockId, Instant at);

    ExamVersion saveVersion(ExamVersion version);

    /** The exams open to anyone: a published version, the latest one, the most recently opened first. */
    Paged<PublishedExam> searchPublished(ExamSearch search, PageQuery page);

    /** A published exam even once it is offline: whoever is sitting it, or sat it, still reaches it. */
    Optional<PublishedExam> findPublishedBySlug(String slug);

    /** A published exam that anyone may still read, sign up for and start. */
    default Optional<PublishedExam> findOpenBySlug(String slug) {
        return findPublishedBySlug(slug).filter(found -> !found.exam().isRetired());
    }

    /** How many open exams each theme holds; themes with none are absent. */
    Map<Long, Long> countPublishedByCategory();

    Map<Long, Long> countPublishedByTag();
}
