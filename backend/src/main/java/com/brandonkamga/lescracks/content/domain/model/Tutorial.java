package com.brandonkamga.lescracks.content.domain.model;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.Instant;
import java.util.HashSet;
import java.util.Optional;
import java.util.Set;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/**
 * A video tutorial hosted on YouTube. The thumbnail is derived from the URL unless the admin
 * uploads a cover, which then wins everywhere.
 */
@Data
@Builder(toBuilder = true)
@NoArgsConstructor
@AllArgsConstructor
public class Tutorial {

    private static final Pattern VIDEO_ID = Pattern.compile("(?:youtu\\.be/|[?&]v=|/(?:shorts|embed|live)/)([\\w-]{11})");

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

    /** YouTube's identifier of the video, when the link carries one. */
    public Optional<String> videoId() {
        Matcher match = VIDEO_ID.matcher(youtubeUrl);
        return match.find() ? Optional.of(match.group(1)) : Optional.empty();
    }

    public boolean isPublished() {
        return status == TutorialStatus.PUBLISHED;
    }
}
