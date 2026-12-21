package com.brandonkamga.lescracks.course.domain.port;

import com.brandonkamga.lescracks.course.domain.model.CourseCompleted;

/** What the courses tell the rest of the platform; who listens is not their concern. */
public interface CourseEvents {

    void completed(CourseCompleted event);
}
