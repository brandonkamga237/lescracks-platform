package com.brandonkamga.lescracks.exam.infra.event;

import com.brandonkamga.lescracks.exam.domain.model.ExamResultPublished;
import com.brandonkamga.lescracks.exam.domain.model.ExamSubmitted;
import com.brandonkamga.lescracks.exam.domain.port.ExamEvents;

import org.springframework.context.ApplicationEventPublisher;
import org.springframework.stereotype.Component;

/** Hands the exams' events to Spring, where listeners react without the exams knowing them. */
@Component
public class SpringExamEvents implements ExamEvents {

    private final ApplicationEventPublisher publisher;

    public SpringExamEvents(ApplicationEventPublisher publisher) {
        this.publisher = publisher;
    }

    @Override
    public void submitted(ExamSubmitted event) {
        publisher.publishEvent(event);
    }

    @Override
    public void resultPublished(ExamResultPublished event) {
        publisher.publishEvent(event);
    }
}
