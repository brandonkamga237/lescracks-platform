package com.brandonkamga.lescracks.course.domain.port;

import com.brandonkamga.lescracks.course.domain.model.Lesson;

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

    Lesson save(Lesson lesson);

    /** Gives the lessons the positions 0, 1, 2… in the order of the ids, in one statement. */
    void arrange(Long courseId, List<Long> orderedIds);

    void delete(Long id);
}
