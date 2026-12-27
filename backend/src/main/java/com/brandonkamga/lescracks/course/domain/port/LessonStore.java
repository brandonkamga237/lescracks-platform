package com.brandonkamga.lescracks.course.domain.port;

import com.brandonkamga.lescracks.course.domain.model.Lesson;
import com.brandonkamga.lescracks.course.domain.model.LessonContent;
import com.brandonkamga.lescracks.course.domain.model.LessonSize;
import com.brandonkamga.lescracks.course.domain.model.PublishedLesson;

import java.time.Instant;
import java.util.Collection;
import java.util.List;
import java.util.Map;
import java.util.Optional;

public interface LessonStore {

    /** In reading order. */
    List<Lesson> list(Long courseId);

    Optional<Lesson> find(Long courseId, Long id);

    boolean slugTaken(Long courseId, String slug);

    /** How many lessons each course holds, in one query; a course without any is absent. */
    Map<Long, Integer> countByCourse(Collection<Long> courseIds);

    /** The course of every lesson, keyed by lesson id. */
    Map<Long, Long> courseByLesson();

    /** The lessons among these ids that belong to a published course, in one query. */
    List<PublishedLesson> findPublished(Collection<Long> ids);

    /** Every lesson of every published course, in one query, for the sitemap. */
    List<PublishedLesson> listPublished();

    Lesson save(Lesson lesson);

    /** Gives the lessons the positions 0, 1, 2… in the order of the ids, in one statement. */
    void arrange(Long courseId, List<Long> orderedIds);

    /** What the lesson's page holds. Kept apart from the lesson so a list never carries the texts. */
    Optional<LessonContent> findContent(Long lessonId);

    /** The size of every lesson of a course, in one query and without reading the pages. */
    Map<Long, LessonSize> sizes(Long courseId);

    /** The pages of several lessons in one query; a lesson that does not exist is absent. */
    Map<Long, LessonContent> findContents(Collection<Long> lessonIds);

    void saveContent(LessonContent content, Instant now);

    void delete(Long id);
}
