package com.brandonkamga.lescracks.course.application;

import com.brandonkamga.lescracks.account.application.AccountDirectory;
import com.brandonkamga.lescracks.account.application.AccountSummary;
import com.brandonkamga.lescracks.course.domain.model.DueRef;
import com.brandonkamga.lescracks.course.domain.model.LessonQuestion;
import com.brandonkamga.lescracks.course.domain.model.QuestionAttempt;
import com.brandonkamga.lescracks.course.domain.port.ProgressStore;
import com.brandonkamga.lescracks.course.domain.port.QuestionStore;
import com.brandonkamga.lescracks.course.domain.port.ReviewStore;
import com.brandonkamga.lescracks.shared.exception.NotFoundException;
import com.brandonkamga.lescracks.shared.exception.UnauthenticatedException;

import java.time.Clock;
import java.time.Instant;
import java.util.List;
import java.util.Map;

public class CourseReviewServiceImpl implements CourseReviewService {

    /** A sitting is short enough to finish; the rest waits for the next one. */
    static final int SITTING = 10;

    private final ReviewStore review;
    private final QuestionStore questions;
    private final ProgressStore progress;
    private final AccountDirectory accounts;
    private final Clock clock;

    public CourseReviewServiceImpl(ReviewStore review, QuestionStore questions, ProgressStore progress, AccountDirectory accounts, Clock clock) {
        this.review = review;
        this.questions = questions;
        this.progress = progress;
        this.accounts = accounts;
        this.clock = clock;
    }

    @Override
    public ReviewSession requireSession(String email) {
        Long account = requireAccount(email);
        Instant now = clock.instant();
        List<DueRef> due = review.due(account, now, SITTING);
        Map<Long, LessonQuestion> found = questions.findPublishedByIds(due.stream().map(DueRef::questionId).toList());
        List<ReviewSession.Item> items = due.stream().filter(ref -> found.containsKey(ref.questionId())).map(ref -> new ReviewSession.Item(found.get(ref.questionId()), ref)).toList();
        return new ReviewSession(review.countDue(account, now), items);
    }

    @Override
    public AnswerResult answer(String email, Long questionId, List<Integer> choices, int attempt) {
        Long account = requireAccount(email);
        LessonQuestion question = questions.findPublished(questionId).orElseThrow(() -> new NotFoundException("Question", "id", questionId));
        QuestionChecking.Checked checked = QuestionChecking.check(question, choices, attempt);
        Instant now = clock.instant();
        boolean correct = checked.result().correct();
        progress.recordAttempt(new QuestionAttempt(account, questionId, checked.ticked().stream().sorted().toList(), correct, now));
        if (attempt == 1) review.noteReviewAnswer(account, questionId, correct, now);
        return checked.result();
    }

    private Long requireAccount(String email) {
        return (email == null ? java.util.Optional.<AccountSummary>empty() : accounts.find(email)).map(AccountSummary::getId)
                .orElseThrow(() -> new UnauthenticatedException("Connecte-toi avec ton compte pour réviser."));
    }
}
