package com.brandonkamga.lescracks.course.application;

import java.util.Set;

/** What a reader learns from one try: whether it was right and, once it is, or on the second miss, the right options and why. */
public record AnswerResult(boolean correct, boolean revealed, Set<Integer> rightChoices, String explanation) {
}
