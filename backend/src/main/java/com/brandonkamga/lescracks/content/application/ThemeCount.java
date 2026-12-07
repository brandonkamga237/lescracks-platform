package com.brandonkamga.lescracks.content.application;

import com.brandonkamga.lescracks.taxonomy.domain.model.Category;

/** A theme with the number of published pieces in it: articles or tutorials. */
public record ThemeCount(Category theme, long published) {
}
