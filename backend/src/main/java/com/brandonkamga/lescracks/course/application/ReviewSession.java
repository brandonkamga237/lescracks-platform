package com.brandonkamga.lescracks.course.application;

import com.brandonkamga.lescracks.course.domain.model.DueRef;
import com.brandonkamga.lescracks.course.domain.model.LessonQuestion;

import java.util.List;

/** What a member has to review now: how many questions are due in all, and the first few to answer. */
public record ReviewSession(long due, List<Item> questions) {

    public record Item(LessonQuestion question, DueRef where) {
    }
}
