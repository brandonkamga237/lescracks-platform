package com.brandonkamga.lescracks.course.application;

public interface CourseStatisticsService {

    /** Lessons in reading order; questions the members tried or reported, those to rework first. */
    CourseStatistics requireStatistics(Long courseId);
}
