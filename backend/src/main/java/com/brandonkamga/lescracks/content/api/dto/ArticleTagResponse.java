package com.brandonkamga.lescracks.content.api.dto;

import com.brandonkamga.lescracks.taxonomy.domain.model.Tag;

/** A tag as the blog's filter offers it. */
public record ArticleTagResponse(Long id, String name) {

    public static ArticleTagResponse of(Tag tag) {
        return new ArticleTagResponse(tag.getId(), tag.getName());
    }
}
