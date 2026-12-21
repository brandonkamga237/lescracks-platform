package com.brandonkamga.lescracks.course.infra.engagement;

import com.brandonkamga.lescracks.course.domain.model.PublishedLesson;
import com.brandonkamga.lescracks.course.domain.port.LessonStore;
import com.brandonkamga.lescracks.engagement.application.ContentTargets;
import com.brandonkamga.lescracks.engagement.application.TargetPage;
import com.brandonkamga.lescracks.engagement.domain.model.TargetType;

import org.springframework.stereotype.Component;

import java.util.Collection;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

/** Lessons of published courses as engagement targets. */
@Component
class LessonTargets implements ContentTargets {

    private final LessonStore lessons;

    LessonTargets(LessonStore lessons) {
        this.lessons = lessons;
    }

    @Override
    public TargetType type() {
        return TargetType.LESSON;
    }

    @Override
    public boolean isOpen(Long id) {
        return !lessons.findPublished(List.of(id)).isEmpty();
    }

    @Override
    public Map<Long, TargetPage> describe(Collection<Long> ids) {
        return lessons.findPublished(ids).stream()
                .collect(Collectors.toMap(PublishedLesson::id, lesson -> new TargetPage(lesson.id(), lesson.title(), lesson.path()), (first, second) -> first));
    }
}
