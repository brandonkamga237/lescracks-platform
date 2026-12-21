package com.brandonkamga.lescracks.exam.application;

import com.brandonkamga.lescracks.exam.domain.model.ExamAttempt;
import com.brandonkamga.lescracks.exam.domain.model.ExamResult;
import com.brandonkamga.lescracks.exam.domain.model.ExamVersion;

import java.time.Instant;
import java.util.Map;

/**
 * An attempt as its candidate sees it: the version it is pinned to, the answers kept so far and the file handed out.
 * {@code result} is there once the team published it; {@code nextAttemptAt} when a failure opened another try.
 */
public record Sitting(String examSlug, String examTitle, ExamAttempt attempt, ExamVersion version,
                      Map<String, String> answers, String variantFileName, ExamResult result, Instant nextAttemptAt) {
}
