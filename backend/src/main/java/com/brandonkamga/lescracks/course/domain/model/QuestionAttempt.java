package com.brandonkamga.lescracks.course.domain.model;

import java.time.Instant;
import java.util.List;

/** One try of a member on a question: the positions of the options they ticked, and whether it was right. */
public record QuestionAttempt(Long accountId, Long questionId, List<Integer> choices, boolean correct, Instant at) {
}
