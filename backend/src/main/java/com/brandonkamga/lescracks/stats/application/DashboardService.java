package com.brandonkamga.lescracks.stats.application;

import com.brandonkamga.lescracks.stats.domain.model.ThemeGap;
import com.brandonkamga.lescracks.stats.domain.model.WeeklyMetric;

import java.util.List;

/** The quick overview of the back office: the main figures week by week, and what needs a look. */
public interface DashboardService {

    Dashboard dashboard();

    record Dashboard(WeeklyMetric activeMembers, WeeklyMetric newMembers, WeeklyMetric completedReads,
                     WeeklyMetric articleViews, WeeklyMetric newSubscribers, boolean audienceAvailable,
                     long upcomingEvents, long unconfirmedAccounts, long staleDrafts, List<ThemeGap> writeNext) {
    }
}
