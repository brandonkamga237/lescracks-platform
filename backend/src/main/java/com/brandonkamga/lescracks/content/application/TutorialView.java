package com.brandonkamga.lescracks.content.application;

import com.brandonkamga.lescracks.content.domain.model.Tutorial;
import com.brandonkamga.lescracks.taxonomy.domain.model.Category;

import java.util.List;

/** A tutorial with what its card and page show around it: theme and tag names. */
public record TutorialView(Tutorial tutorial, Category category, List<String> tags) {
}
