package com.brandonkamga.lescracks.exam.application;

import java.util.List;

/** What the team does about the people who signed up: open their access, or refuse it. */
public interface ExamAccessService {

    /** The oldest request first. */
    List<RegistrationLine> listRegistrations(Long examId);

    /**
     * Keeps a variant for the candidate and tells them by email. Refused when the exam has
     * variants and none is left, or when no version of it is published.
     */
    RegistrationLine openAccess(Long examId, Long registrationId);

    RegistrationLine refuse(Long examId, Long registrationId);
}
