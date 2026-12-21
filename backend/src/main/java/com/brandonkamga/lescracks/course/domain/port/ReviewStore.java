package com.brandonkamga.lescracks.course.domain.port;

import com.brandonkamga.lescracks.course.domain.model.DueRef;

import java.time.Instant;
import java.util.List;

public interface ReviewStore {

    /**
     * An answer given in a lesson. A question met for the first time, or missed, is to be reviewed
     * tomorrow in the first box; a right answer to one already known changes nothing.
     */
    void noteLessonAnswer(Long accountId, Long questionId, boolean correct, Instant now);

    /** An answer given in a review: right moves the question up a box, wrong sends it back to the first. */
    void noteReviewAnswer(Long accountId, Long questionId, boolean correct, Instant now);

    /** Questions of published courses whose time has come. */
    long countDue(Long accountId, Instant now);

    /** The most overdue first. */
    List<DueRef> due(Long accountId, Instant now, int limit);
}
