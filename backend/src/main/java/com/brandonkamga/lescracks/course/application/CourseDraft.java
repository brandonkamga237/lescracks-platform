package com.brandonkamga.lescracks.course.application;

import java.util.Collection;

/** What the team writes about a course; the lessons and the publication have their own actions. */
public record CourseDraft(String title, String summary, String prerequisites, String coverImage, Long categoryId,
                          Collection<Long> tagIds, Long nextCourseId) {
}
