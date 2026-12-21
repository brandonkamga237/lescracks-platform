package com.brandonkamga.lescracks.exam.application;

import com.brandonkamga.lescracks.exam.domain.model.SignalKind;

import java.util.List;
import java.util.Optional;

/** An exam as it is sat: starting it, answering, leaving and coming back, sending it. The member is named by their email. */
public interface ExamSittingService {

    /** The attempt of the member, if they started one. */
    Optional<Sitting> findSitting(String slug, String email);

    /** Starts the only attempt of an open access; the clock runs from now. */
    Sitting start(String slug, String email);

    /** Keeps the answer to one question, replacing the previous one; a null answer clears it. */
    void answer(String slug, String email, String blockId, String answerJson);

    void signal(String slug, String email, SignalKind kind);

    /** Sends the attempt for good, declaring whether an AI helped and how. */
    Sitting submit(String slug, String email, Boolean aiUsed, String aiNote);

    /** Asks for the attempt to be read again, once, within a week of its result. */
    Sitting requestReview(String slug, String email);

    /** The attempts whose time and grace ran out without being sent. */
    List<Long> findOverdue();

    /** Sends what was saved of an attempt whose time ran out. */
    void closeOverdue(Long attemptId);
}
