package com.brandonkamga.lescracks.course.application;

import com.brandonkamga.lescracks.shared.paging.PageQuery;

import java.util.List;

/**
 * How the published courses are read. Everything works for a visitor; a member, known by their email,
 * also has their progress followed.
 */
public interface CourseReadingService {

    CourseListing searchCourses(Long categoryId, Long tagId, Integer minStars, PageQuery page, String email);

    CourseOverview requireCourse(String slug, String email);

    LessonReading requireLesson(String courseSlug, String lessonSlug, String email);

    /**
     * Checks a try. attempt counts the tries the reader made on this question in this visit: from the
     * second, the right answer is shown. A signed-in member's try is kept.
     */
    AnswerResult answer(Long questionId, List<Integer> choices, int attempt, String email);

    /** Every published course and lesson, for the sitemap: courses first, then their lessons. */
    List<SitemapPage> listSitemap();

    /** Finishes a lesson that has no questions. */
    LessonReading finish(String courseSlug, String lessonSlug, String email);
}
