package com.brandonkamga.lescracks.exam.api.dto;

import com.brandonkamga.lescracks.exam.application.Sitting;
import com.brandonkamga.lescracks.exam.domain.model.AttemptStatus;
import com.brandonkamga.lescracks.exam.domain.model.Block;
import com.brandonkamga.lescracks.exam.domain.model.BlockType;
import com.brandonkamga.lescracks.exam.domain.model.CodeFile;
import com.brandonkamga.lescracks.exam.domain.model.ExamAttempt;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.databind.node.ObjectNode;

import java.time.Instant;
import java.util.HashSet;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;

/**
 * An exam as its candidate sits it. The blocks have the shape the editor preview already reads, so
 * the sheet is the same for both: {@code correct} and {@code answerKey} are always empty here, and
 * {@code multiple} says whether a quiz takes several answers, which is all the screen needs.
 */
public record SittingResponse(String examSlug, String examTitle, AttemptStatus status, Instant startedAt, Instant deadlineAt,
                              Instant submittedAt, Instant serverNow, long graceSeconds, int durationMinutes, String cover,
                              List<StepBody> steps, Map<String, JsonNode> answers, String workFile, int number,
                              ExamResultBody result, Instant nextAttemptAt) {

    public record StepBody(String title, int points, List<BlockBody> blocks) {
    }

    public record BlockBody(String id, BlockType type, String prompt, int points, List<String> options, List<Integer> correct,
                            String answerKey, String language, List<CodeFile> files, boolean pasteBlocked, boolean multiple) {

        static BlockBody of(Block block) {
            return new BlockBody(block.id(), block.type(), block.prompt(), block.points(), block.options(), List.of(), "",
                    block.language(), block.files(), block.pasteBlocked(), block.correct().size() > 1);
        }
    }

    public static SittingResponse of(Sitting sitting, ObjectMapper json, Instant now) {
        ExamAttempt attempt = sitting.attempt();
        var version = sitting.version();
        Set<String> deposits = new HashSet<>();
        version.getContent().steps().forEach(step -> step.blocks().stream().filter(block -> block.type() == BlockType.DEPOSIT)
                .forEach(block -> deposits.add(block.id())));
        Map<String, JsonNode> answers = new LinkedHashMap<>();
        sitting.answers().forEach((block, text) -> answers.put(block, answer(json, text, deposits.contains(block))));
        return new SittingResponse(sitting.examSlug(), sitting.examTitle(), attempt.getStatus(), attempt.getStartedAt(), attempt.getDeadlineAt(),
                attempt.getSubmittedAt(), now, ExamAttempt.GRACE.toSeconds(), version.getRules().durationMinutes(), version.getPresentation().cover(),
                version.getContent().steps().stream().map(step -> new StepBody(step.title(), step.points(),
                        step.blocks().stream().map(BlockBody::of).toList())).toList(),
                answers, sitting.variantFileName(), attempt.getNumber(), ExamResultBody.of(sitting.result()), sitting.nextAttemptAt());
    }

    /** A deposit answer names the file and its size; where it is kept stays on the server. */
    private static JsonNode answer(ObjectMapper json, String text, boolean deposit) {
        try {
            JsonNode node = json.readTree(text);
            if (deposit && node instanceof ObjectNode file) file.remove("key");
            return node;
        } catch (JsonProcessingException unreadable) {
            return json.nullNode();
        }
    }
}
