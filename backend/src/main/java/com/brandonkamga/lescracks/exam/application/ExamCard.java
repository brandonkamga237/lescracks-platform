package com.brandonkamga.lescracks.exam.application;

import com.brandonkamga.lescracks.exam.domain.model.PublishedExam;

import java.util.List;

/** A line of the list of exams; the theme is absent while the exam has none. */
public record ExamCard(PublishedExam exam, String theme, List<String> tags) {
}
