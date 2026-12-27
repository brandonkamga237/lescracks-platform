package com.brandonkamga.lescracks.course.api.dto;

import com.brandonkamga.lescracks.course.application.CourseReception;
import com.brandonkamga.lescracks.course.domain.model.CourseRating;

import java.time.LocalDate;
import java.util.List;
import java.util.stream.IntStream;

/** stars counts the ratings from one star to five, in that order. newcomers leaves out the days without anybody. */
public record CourseReceptionResponse(int readers, int members, int started, int finished, List<DayResponse> newcomers, RatingResponse rating, List<Integer> stars) {

    public record DayResponse(LocalDate date, int people) {
    }

    public static CourseReceptionResponse of(CourseReception reception) {
        return new CourseReceptionResponse(reception.readers().people(), reception.readers().members(), reception.started(), reception.finished(),
                reception.readers().newcomers().stream().map(day -> new DayResponse(day.date(), day.people())).toList(), RatingResponse.of(reception.rating()),
                IntStream.rangeClosed(1, CourseRating.MAX_STARS).map(stars -> reception.stars().getOrDefault(stars, 0)).boxed().toList());
    }
}
