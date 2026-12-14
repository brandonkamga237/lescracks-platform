package com.brandonkamga.lescracks.stats.api.dto;

import com.brandonkamga.lescracks.stats.application.DashboardService.Dashboard;
import com.brandonkamga.lescracks.stats.domain.model.Forecast;
import com.brandonkamga.lescracks.stats.domain.model.ThemeGap;
import com.brandonkamga.lescracks.stats.domain.model.WeeklyMetric;

import java.util.List;

public record DashboardResponse(Metric activeMembers, Metric newMembers, Metric completedReads, Metric articleViews,
                                Metric newSubscribers, boolean audienceAvailable, long upcomingEvents,
                                long unconfirmedAccounts, long staleDrafts, List<ThemeGap> writeNext) {

    /** {@code weeks} are oldest first; {@code low} and {@code high} bound an ordinary week, once there is one. */
    public record Metric(List<Long> weeks, Long current, Long low, Long high, String verdict, Forecast forecast) {
        static Metric of(WeeklyMetric metric) {
            return new Metric(metric.weeks(), metric.current(),
                    metric.usual() == null ? null : metric.usual().low(),
                    metric.usual() == null ? null : metric.usual().high(),
                    metric.verdict().name(), metric.forecast());
        }
    }

    public static DashboardResponse of(Dashboard dashboard) {
        return new DashboardResponse(Metric.of(dashboard.activeMembers()), Metric.of(dashboard.newMembers()),
                Metric.of(dashboard.completedReads()), Metric.of(dashboard.articleViews()),
                Metric.of(dashboard.newSubscribers()), dashboard.audienceAvailable(), dashboard.upcomingEvents(),
                dashboard.unconfirmedAccounts(), dashboard.staleDrafts(), dashboard.writeNext());
    }
}
