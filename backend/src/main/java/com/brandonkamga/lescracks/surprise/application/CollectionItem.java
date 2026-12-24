package com.brandonkamga.lescracks.surprise.application;

import com.brandonkamga.lescracks.surprise.domain.model.SurpriseItem;

/** An item with the name of its domain, null while it has none. */
public record CollectionItem(SurpriseItem item, String domain) {
}
