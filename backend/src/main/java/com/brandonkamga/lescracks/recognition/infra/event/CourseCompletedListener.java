package com.brandonkamga.lescracks.recognition.infra.event;

import com.brandonkamga.lescracks.course.domain.model.CourseCompleted;
import com.brandonkamga.lescracks.recognition.application.CourseBadgeRules;

import org.springframework.context.event.EventListener;
import org.springframework.stereotype.Component;

/** Runs in the transaction that finished the course, so the last answer and its badge go together. */
@Component
public class CourseCompletedListener {

    private final CourseBadgeRules rules;

    public CourseCompletedListener(CourseBadgeRules rules) {
        this.rules = rules;
    }

    @EventListener
    public void awardBadge(CourseCompleted completed) {
        rules.onCourseCompleted(completed.accountId(), completed.courseTitle());
    }
}
