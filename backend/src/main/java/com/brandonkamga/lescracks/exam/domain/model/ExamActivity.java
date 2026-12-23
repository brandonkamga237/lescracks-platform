package com.brandonkamga.lescracks.exam.domain.model;

/**
 * What is going on around one exam, for the team that runs it: who waits for a copy, who sits it, how many
 * copies wait for a grader, how the results fall, and how many variants are left to hand out.
 */
public record ExamActivity(long waiting, long open, long sitting, long toGrade, long passed, long failed, long variants, long freeVariants) {

    public static final ExamActivity NONE = new ExamActivity(0, 0, 0, 0, 0, 0, 0, 0);
}
