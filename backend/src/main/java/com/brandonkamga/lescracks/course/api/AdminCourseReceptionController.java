package com.brandonkamga.lescracks.course.api;

import com.brandonkamga.lescracks.course.api.dto.CourseFeedbackResponse;
import com.brandonkamga.lescracks.course.api.dto.CourseFiguresResponse;
import com.brandonkamga.lescracks.course.api.dto.CourseReceptionResponse;
import com.brandonkamga.lescracks.course.application.CourseReceptionService;
import com.brandonkamga.lescracks.course.domain.model.FeedbackSearch;
import com.brandonkamga.lescracks.shared.dto.PageResponse;
import com.brandonkamga.lescracks.shared.paging.PageQuery;

import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/courses/admin")
@PreAuthorize("hasRole('ADMIN')")
public class AdminCourseReceptionController {

    private static final int MAX_PAGE_SIZE = 50;

    private final CourseReceptionService reception;

    public AdminCourseReceptionController(CourseReceptionService reception) {
        this.reception = reception;
    }

    @GetMapping("/figures")
    public List<CourseFiguresResponse> figures() {
        return reception.listFigures().stream().map(CourseFiguresResponse::of).toList();
    }

    @GetMapping("/{id}/reception")
    public CourseReceptionResponse reception(@PathVariable Long id) {
        return CourseReceptionResponse.of(reception.requireReception(id));
    }

    @GetMapping("/feedback")
    public PageResponse<CourseFeedbackResponse> feedback(@RequestParam(required = false) Long courseId, @RequestParam(required = false) Integer stars,
                                                         @RequestParam(defaultValue = "false") boolean commented,
                                                         @RequestParam(defaultValue = "0") int page, @RequestParam(defaultValue = "20") int size) {
        return PageResponse.of(reception.searchFeedback(new FeedbackSearch(courseId, stars, commented),
                new PageQuery(Math.max(0, page), Math.clamp(size, 1, MAX_PAGE_SIZE))), CourseFeedbackResponse::of);
    }
}
