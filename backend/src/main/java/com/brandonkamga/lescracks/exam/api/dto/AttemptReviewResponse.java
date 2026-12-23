package com.brandonkamga.lescracks.exam.api.dto;

import com.brandonkamga.lescracks.exam.application.AttemptReview;
import com.brandonkamga.lescracks.exam.domain.model.AttemptStatus;
import com.brandonkamga.lescracks.exam.domain.model.Block;
import com.brandonkamga.lescracks.exam.domain.model.BlockType;
import com.brandonkamga.lescracks.exam.domain.model.CodeFile;
import com.brandonkamga.lescracks.exam.domain.model.ExamGrade;
import com.brandonkamga.lescracks.exam.domain.model.GradeSource;
import com.brandonkamga.lescracks.exam.domain.model.SignalKind;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.databind.node.ObjectNode;

import java.time.Instant;
import java.util.List;
import java.util.Map;

/** What a grader reads about an attempt: the questions with their expected answers, what was answered and the grades. */
public record AttemptReviewResponse(Long id, int number, String name, String email, AttemptStatus status, Instant startedAt, Instant submittedAt,
                                    Boolean submittedOnTime, Boolean aiUsed, String aiNote, Map<SignalKind, Long> signals, int passPercent,
                                    List<StepBody> steps, List<String> pending, ExamResultBody result) {

    public record StepBody(String title, int minimumPoints, List<QuestionBody> blocks) {
    }

    public record GradeBody(int points, GradeSource source, String comment) {
    }

    public record QuestionBody(String id, BlockType type, String prompt, int points, List<String> options, List<Integer> correct,
                               String answerKey, String language, List<CodeFile> files, JsonNode answer, GradeBody grade, String expected,
                               boolean withdrawn) {
    }

    public static AttemptReviewResponse of(AttemptReview review, ObjectMapper json) {
        var attempt = review.attempt();
        var version = review.version();
        return new AttemptReviewResponse(attempt.getId(), attempt.getNumber(), review.name(), review.email(), attempt.getStatus(), attempt.getStartedAt(),
                attempt.getSubmittedAt(), attempt.getSubmittedOnTime(), attempt.getAiUsed(), attempt.getAiNote(), review.signals(),
                version.getRules().passPercent(),
                version.getContent().steps().stream().map(step -> new StepBody(step.title(), step.minimumPoints(),
                        step.blocks().stream().map(block -> question(block, review, json)).toList())).toList(),
                review.pending(), ExamResultBody.of(review.result()));
    }

    private static QuestionBody question(Block block, AttemptReview review, ObjectMapper json) {
        ExamGrade grade = review.grades().get(block.id());
        return new QuestionBody(block.id(), block.type(), block.prompt(), block.points(), block.options(), block.correct(), block.answerKey(),
                block.language(), block.files(), answer(json, review.answers().get(block.id()), block.type() == BlockType.DEPOSIT),
                grade == null ? null : new GradeBody(grade.points(), grade.source(), grade.comment()), review.expected().get(block.answerKey()),
                review.withdrawn().contains(block.id()));
    }

    private static JsonNode answer(ObjectMapper json, String text, boolean deposit) {
        if (text == null) return null;
        try {
            JsonNode node = json.readTree(text);
            if (deposit && node instanceof ObjectNode file) file.remove("key");
            return node;
        } catch (JsonProcessingException unreadable) {
            return null;
        }
    }
}
