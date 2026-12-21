package com.brandonkamga.lescracks.course.application;

/** Moves a whole course in and out as one Markdown file. */
public interface CourseMarkdownService {

    /** The file the team downloads: each lesson with its questions written in full. */
    String requireMarkdown(Long courseId);

    /**
     * Reads a file and applies it: a lesson of the same title is rewritten, any other is added at the
     * end, and a lesson the file does not list is left alone. Nothing is written if one lesson is wrong.
     */
    ImportResult importMarkdown(Long courseId, String markdown);

    record ImportResult(int created, int updated, int questions) {
    }
}
