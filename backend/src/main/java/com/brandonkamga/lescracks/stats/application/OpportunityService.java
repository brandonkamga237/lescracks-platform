package com.brandonkamga.lescracks.stats.application;

import java.util.List;

/** The themes members ask for, against what exists on them and how it is read. */
public interface OpportunityService {

    Opportunities opportunities();

    /** Themes in the order to write about them; readings cover ninety days, zero when unavailable. */
    record Opportunities(boolean audienceAvailable, List<Theme> themes) {
    }

    record Theme(String theme, long interested, long articles, long opened, long completed) {
    }
}
