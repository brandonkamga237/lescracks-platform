package com.brandonkamga.lescracks.course.api.dto;

import com.brandonkamga.lescracks.course.application.CourseStatistics;
import com.brandonkamga.lescracks.course.domain.model.LessonKind;

import java.util.List;

public record CourseStatisticsResponse(List<LessonLine> lessons, List<QuestionLine> questions) {

    public record LessonLine(Long id, String slug, String title, LessonKind kind, int started, int finished, int dropped) {
    }

    /** {@code successPercent} stays null while too few members tried, so a small sample is not read as a rate. */
    public record QuestionLine(Long id, String key, Long lessonId, String lessonTitle, String stem, int members, Integer successPercent, boolean ambiguous,
                               String wrongOption, int reports) {
    }

    public static CourseStatisticsResponse of(CourseStatistics statistics) {
        return new CourseStatisticsResponse(
                statistics.lessons().stream().map(line -> new LessonLine(line.lesson().id(), line.lesson().slug(), line.lesson().title(), line.lesson().kind(),
                        line.figures().started(), line.figures().finished(), line.figures().dropped())).toList(),
                statistics.questions().stream().map(line -> new QuestionLine(line.question().id(), line.question().key(), line.lesson().id(), line.lesson().title(),
                        line.question().stem(), line.figures().members(), line.figures().successPercent(), line.figures().ambiguous(), line.wrongOption(),
                        line.figures().reports())).toList());
    }
}
