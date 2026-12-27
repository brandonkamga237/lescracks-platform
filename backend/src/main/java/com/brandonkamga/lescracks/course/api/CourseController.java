package com.brandonkamga.lescracks.course.api;

import com.brandonkamga.lescracks.course.api.dto.AnswerRequest;
import com.brandonkamga.lescracks.course.api.dto.AnswerResponse;
import com.brandonkamga.lescracks.course.api.dto.CourseListingResponse;
import com.brandonkamga.lescracks.course.api.dto.CourseOverviewResponse;
import com.brandonkamga.lescracks.course.api.dto.LessonReadingResponse;
import com.brandonkamga.lescracks.course.application.CourseReadingService;
import com.brandonkamga.lescracks.shared.paging.PageQuery;

import jakarta.validation.Valid;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

/** The published courses, open to visitors; a signed-in member also gets their progress and keeps their answers. */
@RestController
@RequestMapping("/api/courses")
public class CourseController {

    private static final int MAX_PAGE_SIZE = 50;

    private final CourseReadingService reading;

    public CourseController(CourseReadingService reading) {
        this.reading = reading;
    }

    @GetMapping
    public CourseListingResponse search(@RequestParam(required = false) Long categoryId, @RequestParam(required = false) Long tagId, @RequestParam(required = false) Integer stars,
                                        @RequestParam(defaultValue = "0") int page, @RequestParam(defaultValue = "12") int size, Authentication who) {
        return CourseListingResponse.of(reading.searchCourses(categoryId, tagId, stars, new PageQuery(Math.max(0, page), Math.clamp(size, 1, MAX_PAGE_SIZE)), email(who)));
    }

    @GetMapping("/{slug}")
    public CourseOverviewResponse course(@PathVariable String slug, Authentication who) {
        return CourseOverviewResponse.of(reading.requireCourse(slug, email(who)));
    }

    @GetMapping("/{slug}/lessons/{lessonSlug}")
    public LessonReadingResponse lesson(@PathVariable String slug, @PathVariable String lessonSlug, Authentication who) {
        return LessonReadingResponse.of(reading.requireLesson(slug, lessonSlug, email(who)));
    }

    @PostMapping("/{slug}/lessons/{lessonSlug}/finish")
    public LessonReadingResponse finish(@PathVariable String slug, @PathVariable String lessonSlug, Authentication who) {
        return LessonReadingResponse.of(reading.finish(slug, lessonSlug, email(who)));
    }

    @PostMapping("/questions/{id}/answer")
    public AnswerResponse answer(@PathVariable Long id, @Valid @RequestBody AnswerRequest request, Authentication who) {
        return AnswerResponse.of(reading.answer(id, request.choices(), request.attempt(), email(who)));
    }

    private static String email(Authentication who) {
        return who == null || !who.isAuthenticated() ? null : who.getName();
    }
}
