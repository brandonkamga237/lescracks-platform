package com.brandonkamga.lescracks.course.application;

import com.brandonkamga.lescracks.course.domain.model.Lesson;
import com.brandonkamga.lescracks.course.domain.model.LessonKind;
import com.brandonkamga.lescracks.shared.paging.PageQuery;
import com.brandonkamga.lescracks.shared.paging.Paged;

import java.util.List;

/** How the team writes courses and arranges their lessons. */
public interface CourseAuthoringService {

    Paged<CourseRow> listCourses(PageQuery page);

    CourseDetail requireCourse(Long id);

    /** A draft with only a title; the rest is written afterwards. */
    CourseDetail create(String title);

    CourseDetail update(Long id, CourseDraft draft);

    CourseDetail publish(Long id);

    CourseDetail unpublish(Long id);

    void delete(Long id);

    Lesson addLesson(Long courseId, String title, LessonKind kind);

    Lesson updateLesson(Long courseId, Long lessonId, String title, LessonKind kind);

    /** The ids of every lesson of the course, in their new order. */
    List<Lesson> reorderLessons(Long courseId, List<Long> orderedIds);

    void removeLesson(Long courseId, Long lessonId);
}
