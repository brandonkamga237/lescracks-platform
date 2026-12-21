package com.brandonkamga.lescracks.course.api.dto;

import com.brandonkamga.lescracks.course.application.AnswerResult;

import java.util.List;

public record AnswerResponse(boolean correct, boolean revealed, List<Integer> rightChoices, String explanation) {

    public static AnswerResponse of(AnswerResult result) {
        return new AnswerResponse(result.correct(), result.revealed(), result.rightChoices() == null ? null : result.rightChoices().stream().sorted().toList(), result.explanation());
    }
}
