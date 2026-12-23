package com.brandonkamga.lescracks.exam.application;

import com.brandonkamga.lescracks.exam.domain.model.PublishedExam;

import java.util.List;

/** The presentation of one exam, open to anyone: what it asks, never the answers. */
public record ExamPage(PublishedExam exam, String theme, List<String> tags, long participants) {
}
