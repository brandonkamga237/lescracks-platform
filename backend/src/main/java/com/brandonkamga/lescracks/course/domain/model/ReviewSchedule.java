package com.brandonkamga.lescracks.course.domain.model;

/** The boxes of the review: a question answered right moves up one and waits longer, a miss sends it back to the first. */
public final class ReviewSchedule {

    /** Days to wait in each box, the first box first. */
    public static final int[] DAYS = {1, 3, 7, 21};

    private ReviewSchedule() {
    }

    public static int boxAfter(int box, boolean correct) {
        return correct ? Math.min(box + 1, DAYS.length) : 1;
    }

    public static int daysIn(int box) {
        if (box < 1 || box > DAYS.length) throw new IllegalArgumentException("Unknown box " + box);
        return DAYS[box - 1];
    }
}
