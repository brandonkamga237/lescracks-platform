package com.brandonkamga.lescracks.course.domain.port;

import com.brandonkamga.lescracks.course.domain.model.Course;
import com.brandonkamga.lescracks.course.domain.model.CourseSearch;
import com.brandonkamga.lescracks.shared.paging.PageQuery;
import com.brandonkamga.lescracks.shared.paging.Paged;

import java.util.Collection;
import java.util.Map;
import java.util.Optional;

public interface CourseStore {

    /** Every course, the last touched first; tags come in one more query for the whole page. */
    Paged<Course> listAll(PageQuery page);

    /** The published courses, the latest published first; tags come in one more query for the whole page. */
    Paged<Course> searchPublished(CourseSearch search, PageQuery page);

    Optional<Course> findPublishedBySlug(String slug);

    /** Published courses per theme, keyed by category id. */
    Map<Long, Long> countPublishedByCategory();

    /** Published courses per tag, keyed by tag id. */
    Map<Long, Long> countPublishedByTag();

    Optional<Course> findById(Long id);

    /** The titles of several courses in one query, by id. */
    Map<Long, String> titles(Collection<Long> ids);

    boolean slugTaken(String slug);

    Course save(Course course);

    void delete(Long id);
}
