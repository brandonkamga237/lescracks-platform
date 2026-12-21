package com.brandonkamga.lescracks.exam.domain.model;

public enum BlockType {
    TEXT(Grading.MANUAL),
    RECALL(Grading.NONE),
    FILE(Grading.NONE),
    QUIZ(Grading.AUTOMATIC),
    SHORT(Grading.SUGGESTED),
    WRITTEN(Grading.MANUAL),
    CODE(Grading.MANUAL),
    SPOT(Grading.AUTOMATIC),
    ORDER(Grading.AUTOMATIC),
    LINK(Grading.MANUAL),
    DEPOSIT(Grading.MANUAL);

    private final Grading grading;

    BlockType(Grading grading) {
        this.grading = grading;
    }

    public Grading grading() {
        return grading;
    }

    /** A recall or a file to download asks nothing, so it can carry no point. */
    public boolean canScore() {
        return grading != Grading.NONE;
    }

    /** An instruction may carry points, checked in what the candidate hands in, or none. */
    public boolean mustScore() {
        return canScore() && this != TEXT;
    }

    /** The kinds that expect something to be typed, ticked, ordered or sent. */
    public boolean asksAnswer() {
        return this != TEXT && this != RECALL && this != FILE;
    }
}
