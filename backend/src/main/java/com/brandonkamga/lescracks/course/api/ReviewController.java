package com.brandonkamga.lescracks.course.api;

import com.brandonkamga.lescracks.course.api.dto.AnswerRequest;
import com.brandonkamga.lescracks.course.api.dto.AnswerResponse;
import com.brandonkamga.lescracks.course.api.dto.ReviewResponse;
import com.brandonkamga.lescracks.course.application.CourseReviewService;

import jakarta.validation.Valid;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.security.Principal;

/** The review of the signed-in member, under /api/me so a member only ever sees their own. */
@RestController
@RequestMapping("/api/me/review")
public class ReviewController {

    private final CourseReviewService review;

    public ReviewController(CourseReviewService review) {
        this.review = review;
    }

    @GetMapping
    public ReviewResponse session(Principal principal) {
        return ReviewResponse.of(review.requireSession(principal.getName()));
    }

    @PostMapping("/questions/{id}/answer")
    public AnswerResponse answer(@PathVariable Long id, @Valid @RequestBody AnswerRequest request, Principal principal) {
        return AnswerResponse.of(review.answer(principal.getName(), id, request.choices(), request.attempt()));
    }
}
