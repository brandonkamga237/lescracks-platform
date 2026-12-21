package com.brandonkamga.lescracks.course.application;

import com.brandonkamga.lescracks.account.application.AccountDirectory;
import com.brandonkamga.lescracks.account.application.AccountSummary;
import com.brandonkamga.lescracks.course.domain.model.LessonQuestion;
import com.brandonkamga.lescracks.course.domain.port.QuestionReports;
import com.brandonkamga.lescracks.course.domain.port.QuestionStore;
import com.brandonkamga.lescracks.shared.exception.BadRequestException;
import com.brandonkamga.lescracks.shared.exception.NotFoundException;
import com.brandonkamga.lescracks.shared.exception.UnauthenticatedException;

import java.time.Clock;
import java.util.Optional;

public class QuestionReportingServiceImpl implements QuestionReportingService {

    public static final int MAX_REASON = 500;

    private final QuestionStore questions;
    private final QuestionReports reports;
    private final AccountDirectory accounts;
    private final Clock clock;

    public QuestionReportingServiceImpl(QuestionStore questions, QuestionReports reports, AccountDirectory accounts, Clock clock) {
        this.questions = questions;
        this.reports = reports;
        this.accounts = accounts;
        this.clock = clock;
    }

    @Override
    public void report(String email, Long questionId, String reason) {
        Long account = (email == null ? Optional.<AccountSummary>empty() : accounts.find(email)).map(AccountSummary::getId)
                .orElseThrow(() -> new UnauthenticatedException("Connecte-toi avec ton compte pour signaler une question."));
        LessonQuestion question = questions.findPublished(questionId).orElseThrow(() -> new NotFoundException("Question", "id", questionId));
        String cleaned = reason == null ? "" : reason.trim();
        if (cleaned.length() > MAX_REASON) {
            throw new BadRequestException("Le motif tient en " + MAX_REASON + " caractères au plus.");
        }
        reports.report(account, question.id(), cleaned, clock.instant());
    }
}
