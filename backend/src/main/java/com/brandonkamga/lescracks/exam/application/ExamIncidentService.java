package com.brandonkamga.lescracks.exam.application;

/** What the team does when something went wrong on its side: an outage, a wrong subject, a bad question. */
public interface ExamIncidentService {

    /**
     * Cancels an attempt whose result is not published. It does not count against the candidate, who
     * may start again at once with another variant and is told so by email.
     */
    void cancelAttempt(Long examId, Long attemptId);

    /**
     * Sets a question of the attempt's version aside and works every published result of that version
     * out again. A result only moves in the candidate's favour, and a new pass is emailed and certified.
     */
    void withdrawQuestion(Long examId, Long attemptId, String blockId);
}
