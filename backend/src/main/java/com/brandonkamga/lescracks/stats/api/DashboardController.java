package com.brandonkamga.lescracks.stats.api;

import com.brandonkamga.lescracks.stats.api.dto.DashboardResponse;
import com.brandonkamga.lescracks.stats.application.ContentPerformanceService;
import com.brandonkamga.lescracks.stats.application.DashboardService;

import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/admin/stats")
@PreAuthorize("hasRole('ADMIN')")
public class DashboardController {

    private final DashboardService dashboard;

    private final ContentPerformanceService performance;

    public DashboardController(DashboardService dashboard, ContentPerformanceService performance) {
        this.dashboard = dashboard;
        this.performance = performance;
    }

    @GetMapping("/content-performance")
    public ContentPerformanceService.Performance contentPerformance() {
        return performance.performance();
    }

    @GetMapping("/dashboard")
    public DashboardResponse dashboard() {
        return DashboardResponse.of(dashboard.dashboard());
    }
}
