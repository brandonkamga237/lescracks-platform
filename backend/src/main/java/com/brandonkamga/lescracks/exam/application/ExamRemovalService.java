package com.brandonkamga.lescracks.exam.application;

/** Deleting an exam for good, published or not. */
public interface ExamRemovalService {

    /**
     * Drops the exam with its versions, variants, registrations and copies, and the files behind them.
     * The certificates it earned stay valid. Refused while a candidate is sitting it.
     */
    void remove(Long id);
}
