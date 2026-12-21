package com.brandonkamga.lescracks.course.api;

import com.brandonkamga.lescracks.course.api.dto.CourseImportResponse;
import com.brandonkamga.lescracks.course.api.dto.CourseMarkdownRequest;
import com.brandonkamga.lescracks.course.api.dto.CourseMarkdownResponse;
import com.brandonkamga.lescracks.course.application.CourseMarkdownService;

import jakarta.validation.Valid;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/courses/admin/{id}/markdown")
@PreAuthorize("hasRole('ADMIN')")
public class AdminCourseMarkdownController {

    private final CourseMarkdownService files;

    public AdminCourseMarkdownController(CourseMarkdownService files) {
        this.files = files;
    }

    @GetMapping
    public CourseMarkdownResponse export(@PathVariable Long id) {
        return new CourseMarkdownResponse(files.requireMarkdown(id));
    }

    @PostMapping
    public CourseImportResponse importFile(@PathVariable Long id, @Valid @RequestBody CourseMarkdownRequest request) {
        return CourseImportResponse.of(files.importMarkdown(id, request.markdown()));
    }
}
