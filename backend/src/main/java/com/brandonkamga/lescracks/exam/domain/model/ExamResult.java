package com.brandonkamga.lescracks.exam.domain.model;

import com.brandonkamga.lescracks.shared.exception.ConflictException;

import java.time.Duration;
import java.time.Instant;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;

/** What the team published about an attempt: frozen, unless a question is withdrawn, and then only for the better. */
public record ExamResult(Long attemptId, int points, int maxPoints, int percent, boolean passed, boolean distinction,
                         List<StepResult> steps, Instant publishedAt, Instant reviewRequestedAt) {

    /** The candidate may ask for a second reading this long after the result. */
    public static final Duration REVIEW_WINDOW = Duration.ofDays(7);

    public ExamResult {
        steps = steps == null ? List.of() : List.copyOf(steps);
    }

    /** The questions that still wait for a grade, or for a grader to confirm the platform's proposal. */
    public static List<String> pending(ExamVersion version, Map<String, ExamGrade> grades) {
        List<String> pending = new ArrayList<>();
        version.getContent().steps().stream().flatMap(step -> step.blocks().stream())
                .filter(block -> block.type().canScore() && block.points() > 0)
                .forEach(block -> {
                    ExamGrade grade = grades.get(block.id());
                    if (grade == null || grade.pending()) pending.add(block.id());
                });
        return pending;
    }

    public static ExamResult publish(Long attemptId, ExamVersion version, Map<String, ExamGrade> grades, Instant now) {
        if (!pending(version, grades).isEmpty()) throw new ConflictException("Il reste des questions à noter avant de publier le résultat.");
        ExamRules rules = version.getRules();
        List<StepResult> steps = new ArrayList<>();
        int total = 0;
        int max = 0;
        boolean minimums = true;
        for (Step step : version.getContent().steps()) {
            int earned = step.blocks().stream().mapToInt(block -> {
                ExamGrade grade = grades.get(block.id());
                return grade == null ? 0 : Math.min(grade.points(), block.points());
            }).sum();
            int possible = step.points();
            boolean reachesMinimum = earned >= step.minimumPoints();
            boolean reachesMark = possible == 0 || earned * 100 >= rules.passPercent() * possible;
            minimums &= reachesMinimum;
            steps.add(new StepResult(step.title(), earned, possible, reachesMinimum && reachesMark));
            total += earned;
            max += possible;
        }
        int percent = max == 0 ? 0 : (int) Math.round(total * 100.0 / max);
        boolean passed = minimums && percent >= rules.passPercent();
        return new ExamResult(attemptId, total, max, percent, passed, passed && percent >= rules.distinctionPercent(), steps, now, null);
    }

    /** The better of this result and the one worked out again; the candidate never loses to a question we got wrong. */
    public ExamResult inFavourOf(ExamResult again) {
        boolean better = again.passed != passed ? again.passed : again.percent > percent;
        return better ? new ExamResult(attemptId, again.points, again.maxPoints, again.percent, again.passed, again.distinction, again.steps,
                publishedAt, reviewRequestedAt) : this;
    }

    /** One request per attempt, within a week of the result. */
    public ExamResult askForReview(Instant now) {
        if (reviewRequestedAt != null) throw new ConflictException("Tu as déjà demandé une relecture pour cette tentative.");
        if (now.isAfter(publishedAt.plus(REVIEW_WINDOW))) throw new ConflictException("Le délai pour demander une relecture est passé.");
        return new ExamResult(attemptId, points, maxPoints, percent, passed, distinction, steps, publishedAt, now);
    }
}
