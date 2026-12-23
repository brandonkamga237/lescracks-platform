package com.brandonkamga.lescracks.exam.domain.model;

import com.brandonkamga.lescracks.shared.exception.BadRequestException;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.Instant;
import java.util.HashSet;
import java.util.Set;

/** An exam as it is known from one version to the next: its address and its name. */
@Data
@Builder(toBuilder = true)
@NoArgsConstructor
@AllArgsConstructor
public class Exam {
    private Long id;
    private String slug;
    private String title;
    private Long categoryId;
    @Builder.Default
    private Set<Long> tagIds = new HashSet<>();
    private Instant createdAt;
    private Instant updatedAt;
    /** Since when the exam is offline; empty while it is open to anyone. */
    private Instant retiredAt;

    public boolean isRetired() {
        return retiredAt != null;
    }

    /** Offline: nobody signs up or starts any more. Retiring twice keeps the first date. */
    public void retire(Instant now) {
        if (retiredAt == null) retiredAt = now;
    }

    public void reopen() {
        retiredAt = null;
    }

    public void rename(String title, Instant now) {
        this.title = requireTitle(title);
        this.updatedAt = now;
    }

    /** The theme and tags are the exam's own, not a version's: filing it never starts a new version. */
    public void classify(Long categoryId, Set<Long> tagIds, Instant now) {
        this.categoryId = categoryId;
        this.tagIds = tagIds == null ? new HashSet<>() : new HashSet<>(tagIds);
        this.updatedAt = now;
    }

    public static String requireTitle(String title) {
        String cleaned = title == null ? "" : title.strip();
        if (cleaned.isEmpty()) throw new BadRequestException("Donne un titre à l’examen.");
        if (cleaned.length() > 200) throw new BadRequestException("Le titre dépasse 200 caractères.");
        return cleaned;
    }
}
