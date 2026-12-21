package com.brandonkamga.lescracks.course.api.dto;

import com.brandonkamga.lescracks.course.application.ReviewSession;
import com.brandonkamga.lescracks.course.domain.model.QuestionForm;

import java.util.List;

/** What a member reviews now. Like in a lesson, a question comes without its right answers. */
public record ReviewResponse(long due, List<ItemResponse> questions) {

    public record ItemResponse(Long id, QuestionForm form, String stem, List<String> options, String courseSlug, String courseTitle, String lessonSlug, String lessonTitle, int box) {
    }

    public static ReviewResponse of(ReviewSession session) {
        return new ReviewResponse(session.due(), session.questions().stream().map(item -> new ItemResponse(item.question().id(), item.question().form(),
                item.question().stem(), item.question().options().stream().map(option -> option.text()).toList(), item.where().courseSlug(),
                item.where().courseTitle(), item.where().lessonSlug(), item.where().lessonTitle(), item.where().box())).toList());
    }
}
