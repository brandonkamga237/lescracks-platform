package com.brandonkamga.lescracks.course.infra.event;

import com.brandonkamga.lescracks.course.domain.model.CourseCompleted;
import com.brandonkamga.lescracks.course.domain.port.CourseEvents;

import org.springframework.context.ApplicationEventPublisher;
import org.springframework.stereotype.Component;

/** Hands the courses' events to Spring, where listeners react without the courses knowing them. */
@Component
public class SpringCourseEvents implements CourseEvents {

    private final ApplicationEventPublisher publisher;

    public SpringCourseEvents(ApplicationEventPublisher publisher) {
        this.publisher = publisher;
    }

    @Override
    public void completed(CourseCompleted event) {
        publisher.publishEvent(event);
    }
}
