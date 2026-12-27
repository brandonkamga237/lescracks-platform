package com.brandonkamga.lescracks.course.api;

import com.brandonkamga.lescracks.course.api.dto.MyRatingResponse;
import com.brandonkamga.lescracks.course.api.dto.RatingRequest;
import com.brandonkamga.lescracks.course.application.CourseRatingService;

import jakarta.validation.Valid;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.security.Principal;

/** The signed-in member's own rating of a course. */
@RestController
@RequestMapping("/api/courses/{slug}/rating")
public class CourseRatingController {

    private final CourseRatingService ratings;

    public CourseRatingController(CourseRatingService ratings) {
        this.ratings = ratings;
    }

    @GetMapping
    public MyRatingResponse mine(@PathVariable String slug, Principal principal) {
        return MyRatingResponse.of(ratings.findMine(slug, principal.getName()));
    }

    @PutMapping
    public MyRatingResponse rate(@PathVariable String slug, @Valid @RequestBody RatingRequest request, Principal principal) {
        return MyRatingResponse.of(ratings.rate(slug, request.stars(), request.comment(), principal.getName()));
    }
}
