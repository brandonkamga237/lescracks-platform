package com.brandonkamga.lescracks.content.api.dto;

import com.brandonkamga.lescracks.content.application.ThemeCount;

/** Only themes that hold at least one published tutorial are listed. */
public record TutorialThemeResponse(Long id, String name, String slug, long tutorialCount) {

    public static TutorialThemeResponse of(ThemeCount entry) {
        var theme = entry.theme();
        return new TutorialThemeResponse(theme.getId(), theme.getName(), theme.getSlug(), entry.published());
    }
}
