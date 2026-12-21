package com.brandonkamga.lescracks.course.api;

import com.brandonkamga.lescracks.course.api.dto.LessonPageRequest;
import com.brandonkamga.lescracks.course.api.dto.LessonPageResponse;
import com.brandonkamga.lescracks.course.api.dto.PastedTextRequest;
import com.brandonkamga.lescracks.course.application.LessonPageService;

import jakarta.validation.Valid;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/courses/admin/{id}/lessons/{lessonId}/page")
@PreAuthorize("hasRole('ADMIN')")
public class AdminLessonPageController {

    private final LessonPageService pages;

    public AdminLessonPageController(LessonPageService pages) {
        this.pages = pages;
    }

    @GetMapping
    public LessonPageResponse get(@PathVariable Long id, @PathVariable Long lessonId) {
        return LessonPageResponse.of(pages.requirePage(id, lessonId));
    }

    @PutMapping
    public LessonPageResponse save(@PathVariable Long id, @PathVariable Long lessonId, @Valid @RequestBody LessonPageRequest request) {
        return LessonPageResponse.of(pages.savePage(id, lessonId, request.toDraft()));
    }

    @PostMapping("/questions")
    public LessonPageResponse addQuestions(@PathVariable Long id, @PathVariable Long lessonId, @Valid @RequestBody PastedTextRequest request) {
        return LessonPageResponse.of(pages.addToPage(id, lessonId, request.text()));
    }
}
