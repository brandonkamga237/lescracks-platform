package com.brandonkamga.lescracks.course.domain.model;

import com.brandonkamga.lescracks.shared.exception.BadRequestException;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.Instant;
import java.util.ArrayList;
import java.util.HashSet;
import java.util.List;
import java.util.Set;

/**
 * A course teaches and trains, it never proves: no mark, no certificate. It is a list of lessons filed under a
 * theme and tags like an article, and may point to the course to take next.
 */
@Data
@Builder(toBuilder = true)
@NoArgsConstructor
@AllArgsConstructor
public class Course {

    public static final int MAX_TITLE = 160;
    public static final int MAX_SUMMARY = 600;
    public static final int MAX_PREREQUISITES = 300;

    private Long id;
    private String slug;
    private String title;
    @Builder.Default
    private String summary = "";
    @Builder.Default
    private String prerequisites = "";
    /** An image uploaded to the platform (/api/files/…), or null. */
    private String coverImage;
    private Long categoryId;
    @Builder.Default
    private Set<Long> tagIds = new HashSet<>();
    private Long nextCourseId;
    @Builder.Default
    private CourseStatus status = CourseStatus.DRAFT;
    private Instant publishedAt;
    private Instant createdAt;
    private Instant updatedAt;

    /** The address shared and indexed; it survives a change of title. */
    public String path() {
        return "/cours/" + slug;
    }

    public boolean isPublished() {
        return status == CourseStatus.PUBLISHED;
    }

    public void edit(String title, String summary, String prerequisites, String coverImage, Instant now) {
        this.title = requireTitle(title);
        this.summary = limited(summary, MAX_SUMMARY, "Le résumé");
        this.prerequisites = limited(prerequisites, MAX_PREREQUISITES, "Les prérequis");
        this.coverImage = cover(coverImage);
        this.updatedAt = now;
    }

    public void file(Long categoryId, Set<Long> tagIds) {
        this.categoryId = categoryId;
        this.tagIds = new HashSet<>(tagIds);
    }

    public void follow(Long nextCourseId) {
        if (nextCourseId != null && nextCourseId.equals(id)) throw new BadRequestException("Un cours ne peut pas être sa propre suite.");
        this.nextCourseId = nextCourseId;
    }

    /** What a published course must have; an empty list means it can be (or stay) published. */
    public List<String> missingForPublication(int lessons) {
        List<String> missing = new ArrayList<>();
        if (summary.isBlank()) missing.add("un résumé");
        if (categoryId == null) missing.add("un thème");
        if (lessons == 0) missing.add("au moins une leçon");
        return missing;
    }

    public void publish(int lessons, Instant now) {
        requireComplete(lessons);
        if (publishedAt == null) publishedAt = now;
        status = CourseStatus.PUBLISHED;
        updatedAt = now;
    }

    public void unpublish(Instant now) {
        status = CourseStatus.DRAFT;
        updatedAt = now;
    }

    /** Refuses a change that would leave a published course without what publishing asked for. */
    public void requireComplete(int lessons) {
        List<String> missing = missingForPublication(lessons);
        if (!missing.isEmpty()) throw new BadRequestException("Pour publier ce cours, il faut " + String.join(", ", missing) + ".");
    }

    public static String requireTitle(String title) {
        String cleaned = title == null ? "" : title.strip();
        if (cleaned.isEmpty()) throw new BadRequestException("Donne un titre au cours.");
        if (cleaned.length() > MAX_TITLE) throw new BadRequestException("Le titre dépasse " + MAX_TITLE + " caractères.");
        return cleaned;
    }

    private static String limited(String text, int max, String subject) {
        String cleaned = text == null ? "" : text.strip();
        if (cleaned.length() > max) throw new BadRequestException(subject + " dépasse " + max + " caractères.");
        return cleaned;
    }

    /** Only an image uploaded to the platform: an arbitrary URL would hotlink someone else's server. */
    private static String cover(String coverImage) {
        if (coverImage == null || coverImage.isBlank()) return null;
        String trimmed = coverImage.strip();
        if (!trimmed.startsWith("/api/files/")) throw new BadRequestException("La couverture doit être une image envoyée sur la plateforme.");
        return trimmed;
    }
}
