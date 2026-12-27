package com.brandonkamga.lescracks.course.domain.port;

import com.brandonkamga.lescracks.course.domain.model.LessonFigures;
import com.brandonkamga.lescracks.course.domain.model.QuestionFigures;

import java.util.List;

/** What the team reads to improve a course: read-only, computed by the database over the members' tries. */
public interface QuestionStatistics {

    /** One line per lesson of the course, in reading order. */
    List<LessonFigures> lessons(Long courseId);

    /** How many members started the course, and how many finished every lesson of it. */
    Reach reach(Long courseId);

    record Reach(int started, int finished) {
    }

    /** The questions of the course that were tried or reported; one nobody touched is absent. */
    List<QuestionFigures> questions(Long courseId);
}
