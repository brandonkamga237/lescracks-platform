package com.brandonkamga.lescracks.course.api.dto;

import com.brandonkamga.lescracks.course.application.CourseReception;

import java.time.Instant;

public record CourseFeedbackResponse(Long courseId, String courseTitle, Long memberId, String memberName, String memberEmail, int stars, String comment, Instant ratedAt) {

    public static CourseFeedbackResponse of(CourseReception.Feedback feedback) {
        var rating = feedback.rating();
        return new CourseFeedbackResponse(rating.courseId(), feedback.courseTitle(), rating.accountId(), feedback.memberName(), feedback.memberEmail(),
                rating.stars(), rating.comment(), rating.ratedAt());
    }
}
