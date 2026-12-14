package com.brandonkamga.lescracks.stats.api;

import com.brandonkamga.lescracks.stats.api.dto.DashboardResponse;
import com.brandonkamga.lescracks.stats.application.ContentPerformanceService;
import com.brandonkamga.lescracks.stats.application.ActivationService;
import com.brandonkamga.lescracks.stats.application.DataQualityService;
import com.brandonkamga.lescracks.stats.application.DashboardService;
import com.brandonkamga.lescracks.stats.application.MemberLifecycleService;
import com.brandonkamga.lescracks.stats.application.OpportunityService;

import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/admin/stats")
@PreAuthorize("hasRole('ADMIN')")
public class DashboardController {

    private final DashboardService dashboard;

    private final ContentPerformanceService performance;

    private final MemberLifecycleService lifecycle;

    private final ActivationService activation;
    private final DataQualityService quality;
    private final OpportunityService opportunities;

    public DashboardController(DashboardService dashboard, ContentPerformanceService performance, MemberLifecycleService lifecycle,
                               ActivationService activation, DataQualityService quality, OpportunityService opportunities) {
        this.dashboard = dashboard;
        this.performance = performance;
        this.lifecycle = lifecycle;
        this.activation = activation;
        this.quality = quality;
        this.opportunities = opportunities;
    }

    @GetMapping("/activation")
    public ActivationService.Activation activation(@RequestParam(defaultValue = "30") int days) {
        return activation.activation(days);
    }

    @GetMapping("/data-quality")
    public DataQualityService.Quality dataQuality() {
        return quality.quality();
    }

    @GetMapping("/opportunities")
    public OpportunityService.Opportunities opportunities() {
        return opportunities.opportunities();
    }

    @GetMapping("/segments")
    public MemberLifecycleService.Segments segments() {
        return lifecycle.segments();
    }

    @GetMapping("/retention")
    public MemberLifecycleService.Returns retention() {
        return lifecycle.retention();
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
