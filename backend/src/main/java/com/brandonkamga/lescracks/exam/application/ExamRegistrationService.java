package com.brandonkamga.lescracks.exam.application;

import java.util.List;
import java.util.Optional;

/** What a member does about their place in an exam: sign up, see where it stands, give it up. */
public interface ExamRegistrationService {

    /** Empty while the member never signed up, or for a visitor. */
    Optional<RegistrationView> findRegistration(String slug, String email);

    /** For a member with a verified address, on an exam that is open: the access opens at once while a variant is free, otherwise it waits for the team. */
    RegistrationView register(String slug, String email);

    RegistrationView withdraw(String slug, String email);

    /** Newest first. */
    List<RegistrationView> listMine(String email);
}
