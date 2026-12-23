package com.brandonkamga.lescracks.exam.application;

import com.brandonkamga.lescracks.exam.domain.model.ExamAttempt;
import com.brandonkamga.lescracks.exam.domain.model.ExamGrade;
import com.brandonkamga.lescracks.exam.domain.model.ExamResult;
import com.brandonkamga.lescracks.exam.domain.model.ExamVersion;
import com.brandonkamga.lescracks.exam.domain.model.SignalKind;

import java.util.List;
import java.util.Map;
import java.util.Set;

/**
 * Everything a grader reads about one attempt: the version it sat, what the candidate answered, the
 * grades so far, the answers expected for their variant, how the sitting went,
 * and the questions of the version that no longer count.
 */
public record AttemptReview(ExamAttempt attempt, String name, String email, ExamVersion version, Map<String, String> answers,
                            Map<String, ExamGrade> grades, Map<String, String> expected, Map<SignalKind, Long> signals,
                            List<String> pending, Set<String> withdrawn, ExamResult result) {
}
