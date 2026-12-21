package com.brandonkamga.lescracks.course.api;

import com.brandonkamga.lescracks.course.api.dto.CourseCreateRequest;
import com.brandonkamga.lescracks.course.api.dto.CourseRequest;
import com.brandonkamga.lescracks.course.api.dto.CourseResponse;
import com.brandonkamga.lescracks.course.api.dto.CourseRowResponse;
import com.brandonkamga.lescracks.course.api.dto.LessonOrderRequest;
import com.brandonkamga.lescracks.course.api.dto.LessonRequest;
import com.brandonkamga.lescracks.course.api.dto.LessonResponse;
import com.brandonkamga.lescracks.course.application.CourseAuthoringService;
import com.brandonkamga.lescracks.shared.dto.PageResponse;
import com.brandonkamga.lescracks.shared.paging.PageQuery;

import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/courses/admin")
@PreAuthorize("hasRole('ADMIN')")
public class AdminCourseController {

    private static final int MAX_PAGE_SIZE = 100;

    private final CourseAuthoringService courses;

    public AdminCourseController(CourseAuthoringService courses) {
        this.courses = courses;
    }

    @GetMapping
    public PageResponse<CourseRowResponse> list(@RequestParam(defaultValue = "0") int page, @RequestParam(defaultValue = "50") int size) {
        return PageResponse.of(courses.listCourses(new PageQuery(Math.max(0, page), Math.clamp(size, 1, MAX_PAGE_SIZE))), CourseRowResponse::of);
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public CourseResponse create(@Valid @RequestBody CourseCreateRequest request) {
        return CourseResponse.of(courses.create(request.title()));
    }

    @GetMapping("/{id}")
    public CourseResponse get(@PathVariable Long id) {
        return CourseResponse.of(courses.requireCourse(id));
    }

    @PutMapping("/{id}")
    public CourseResponse update(@PathVariable Long id, @Valid @RequestBody CourseRequest request) {
        return CourseResponse.of(courses.update(id, request.toDraft()));
    }

    @PostMapping("/{id}/publish")
    public CourseResponse publish(@PathVariable Long id) {
        return CourseResponse.of(courses.publish(id));
    }

    @PostMapping("/{id}/unpublish")
    public CourseResponse unpublish(@PathVariable Long id) {
        return CourseResponse.of(courses.unpublish(id));
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(@PathVariable Long id) {
        courses.delete(id);
    }

    @PostMapping("/{id}/lessons")
    @ResponseStatus(HttpStatus.CREATED)
    public LessonResponse addLesson(@PathVariable Long id, @Valid @RequestBody LessonRequest request) {
        return LessonResponse.of(courses.addLesson(id, request.title(), request.kind()));
    }

    @PutMapping("/{id}/lessons/order")
    public List<LessonResponse> reorder(@PathVariable Long id, @Valid @RequestBody LessonOrderRequest request) {
        return courses.reorderLessons(id, request.ids()).stream().map(LessonResponse::of).toList();
    }

    @PutMapping("/{id}/lessons/{lessonId}")
    public LessonResponse updateLesson(@PathVariable Long id, @PathVariable Long lessonId, @Valid @RequestBody LessonRequest request) {
        return LessonResponse.of(courses.updateLesson(id, lessonId, request.title(), request.kind()));
    }

    @DeleteMapping("/{id}/lessons/{lessonId}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void removeLesson(@PathVariable Long id, @PathVariable Long lessonId) {
        courses.removeLesson(id, lessonId);
    }
}
