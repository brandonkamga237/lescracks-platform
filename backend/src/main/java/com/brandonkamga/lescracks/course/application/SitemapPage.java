package com.brandonkamga.lescracks.course.application;

import java.time.Instant;

/** An address of the course space that engines should know, and when it last changed. */
public record SitemapPage(String path, Instant updatedAt) {
}
