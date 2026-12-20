package com.brandonkamga.lescracks.course.domain.port;

import com.brandonkamga.lescracks.course.domain.model.Course;
import com.brandonkamga.lescracks.shared.paging.PageQuery;
import com.brandonkamga.lescracks.shared.paging.Paged;

import java.util.Optional;

public interface CourseStore {

    /** Every course, the last touched first; tags come in one more query for the whole page. */
    Paged<Course> listAll(PageQuery page);

    Optional<Course> findById(Long id);

    boolean slugTaken(String slug);

    Course save(Course course);

    void delete(Long id);
}
