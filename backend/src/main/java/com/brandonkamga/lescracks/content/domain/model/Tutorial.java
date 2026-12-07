package com.brandonkamga.lescracks.content.domain.model;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.Instant;
import java.util.HashSet;
import java.util.Set;

/**
 * A video tutorial hosted on YouTube. The thumbnail is derived from the URL unless the admin
 * uploads a cover, which then wins everywhere.
 */
@Data
@Builder(toBuilder = true)
@NoArgsConstructor
@AllArgsConstructor
public class Tutorial {

    private Long id;

    private String slug;

    private Long categoryId;

    @Builder.Default
    private Set<Long> tagIds = new HashSet<>();

    private String title;

    private String description;

    private String youtubeUrl;

    /** Uploaded cover (/api/files/…); null means the YouTube thumbnail is shown. */
    private String coverImage;

    private Integer durationMinutes;

    private Instant publishedAt;

    @Builder.Default
    private TutorialStatus status = TutorialStatus.DRAFT;

    @Builder.Default
    private Instant createdAt = Instant.now();

    @Builder.Default
    private Instant updatedAt = Instant.now();

    /** The address shared and indexed; it survives a change of title. */
    public String path() {
        return "/tutoriels/" + slug;
    }

    public boolean isPublished() {
        return status == TutorialStatus.PUBLISHED;
    }
}
