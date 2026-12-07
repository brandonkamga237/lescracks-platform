package com.brandonkamga.lescracks.content.domain.model;

/** Catalogue and back-office filters; null means "any". Without a status, the newest created comes first. */
public record TutorialSearch(TutorialStatus status, String text, Long categoryId, Long tagId) {

    public static TutorialSearch published(String text, Long categoryId, Long tagId) {
        return new TutorialSearch(TutorialStatus.PUBLISHED, text, categoryId, tagId);
    }

    public static TutorialSearch backOffice() {
        return new TutorialSearch(null, null, null, null);
    }
}
