package com.brandonkamga.lescracks.exam.application;

import com.brandonkamga.lescracks.account.application.AccountDirectory;
import com.brandonkamga.lescracks.account.application.AccountSummary;
import com.brandonkamga.lescracks.exam.domain.model.Exam;
import com.brandonkamga.lescracks.exam.domain.model.ExamAttempt;
import com.brandonkamga.lescracks.exam.domain.model.ExamRegistration;
import com.brandonkamga.lescracks.exam.domain.port.ExamAttemptStore;
import com.brandonkamga.lescracks.exam.domain.port.ExamRegistrationStore;
import com.brandonkamga.lescracks.exam.domain.port.ExamStore;
import com.brandonkamga.lescracks.shared.exception.BadRequestException;
import com.brandonkamga.lescracks.shared.exception.NotFoundException;

/** Finds who is sitting what: the member behind an email, their registration to an exam, its attempt. */
class SittingLookup {

    record Place(Exam exam, ExamRegistration registration, AccountSummary member) {
    }

    private final ExamStore exams;
    private final ExamRegistrationStore registrations;
    private final ExamAttemptStore attempts;
    private final AccountDirectory accounts;

    SittingLookup(ExamStore exams, ExamRegistrationStore registrations, ExamAttemptStore attempts, AccountDirectory accounts) {
        this.exams = exams;
        this.registrations = registrations;
        this.attempts = attempts;
        this.accounts = accounts;
    }

    /** An administrator is not a member: they have no seat in an exam. */
    Place place(String slug, String email) {
        if (email == null) throw new BadRequestException("Connecte-toi avec ton compte pour passer un examen.");
        AccountSummary member = accounts.find(email).orElseThrow(() -> new BadRequestException("Seul un membre peut passer un examen."));
        Exam exam = exams.findPublishedBySlug(slug).orElseThrow(() -> new NotFoundException("Examen", "slug", slug)).exam();
        ExamRegistration registration = registrations.find(exam.getId(), member.getId())
                .orElseThrow(() -> new NotFoundException("Inscription", "examen", slug));
        return new Place(exam, registration, member);
    }

    ExamAttempt attempt(Place place) {
        return attempts.findByRegistration(place.registration().getId())
                .orElseThrow(() -> new NotFoundException("Tentative", "examen", place.exam().getSlug()));
    }
}
