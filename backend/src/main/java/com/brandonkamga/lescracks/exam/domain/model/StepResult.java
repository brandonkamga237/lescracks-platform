package com.brandonkamga.lescracks.exam.domain.model;

/** How one step went: {@code acquired} when it reaches the pass mark and its own minimum. */
public record StepResult(String title, int points, int maxPoints, boolean acquired) {
}
