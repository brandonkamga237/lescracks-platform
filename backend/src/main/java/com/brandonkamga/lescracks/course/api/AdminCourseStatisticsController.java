package com.brandonkamga.lescracks.course.api;

import com.brandonkamga.lescracks.course.api.dto.CourseStatisticsResponse;
import com.brandonkamga.lescracks.course.application.CourseStatisticsService;

import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/courses/admin/{id}/statistics")
@PreAuthorize("hasRole('ADMIN')")
public class AdminCourseStatisticsController {

    private final CourseStatisticsService statistics;

    public AdminCourseStatisticsController(CourseStatisticsService statistics) {
        this.statistics = statistics;
    }

    @GetMapping
    public CourseStatisticsResponse statistics(@PathVariable Long id) {
        return CourseStatisticsResponse.of(statistics.requireStatistics(id));
    }
}
