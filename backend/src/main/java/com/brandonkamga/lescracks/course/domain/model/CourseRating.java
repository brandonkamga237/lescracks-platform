package com.brandonkamga.lescracks.course.domain.model;

import com.brandonkamga.lescracks.shared.exception.BadRequestException;

import java.time.Instant;

/** What one member thinks of a course. The comment is for the team and stays empty when there is none. */
public record CourseRating(Long courseId, Long accountId, int stars, String comment, Instant ratedAt) {

    public static final int MAX_STARS = 5;
    public static final int MAX_COMMENT = 1000;

    public CourseRating {
        if (stars < 1 || stars > MAX_STARS) throw new BadRequestException("Choisis entre une et cinq étoiles.");
        comment = comment == null ? "" : comment.trim();
        if (comment.length() > MAX_COMMENT) throw new BadRequestException("Ton avis tient en " + MAX_COMMENT + " caractères au plus.");
    }
}
