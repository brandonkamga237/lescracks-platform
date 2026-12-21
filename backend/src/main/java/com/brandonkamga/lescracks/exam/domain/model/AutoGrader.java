package com.brandonkamga.lescracks.exam.domain.model;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;

import java.util.HashSet;
import java.util.Locale;
import java.util.Map;
import java.util.Optional;
import java.util.Set;

/**
 * What the platform can decide alone: picks and orders, and a short answer compared with the one
 * kept for the candidate's variant. Anything typed at length, code or a file is left to a grader.
 */
public final class AutoGrader {

    private static final ObjectMapper JSON = new ObjectMapper();

    /** The points given by the platform to one answer, and who stands behind them. */
    public record Mark(int points, GradeSource source) {
    }

    private AutoGrader() {
    }

    public static Optional<Mark> grade(Block block, String answerJson, Map<String, String> variantAnswers) {
        return switch (block.type()) {
            case QUIZ, SPOT -> Optional.of(new Mark(sameSet(block, answerJson) ? block.points() : 0, GradeSource.AUTO));
            case ORDER -> Optional.of(new Mark(inOrder(block, answerJson) ? block.points() : 0, GradeSource.AUTO));
            case SHORT -> shortAnswer(block, answerJson, variantAnswers);
            default -> Optional.empty();
        };
    }

    private static Optional<Mark> shortAnswer(Block block, String answerJson, Map<String, String> variantAnswers) {
        String expected = variantAnswers.get(block.answerKey());
        if (expected == null) return Optional.empty();
        JsonNode answer = read(answerJson);
        boolean same = answer != null && answer.isTextual() && normalize(answer.asText()).equals(normalize(expected));
        return Optional.of(new Mark(same ? block.points() : 0, GradeSource.SUGGESTED));
    }

    private static boolean sameSet(Block block, String answerJson) {
        Set<Integer> chosen = positions(answerJson);
        return chosen != null && chosen.equals(new HashSet<>(block.correct()));
    }

    private static boolean inOrder(Block block, String answerJson) {
        JsonNode answer = read(answerJson);
        if (answer == null || !answer.isArray() || answer.size() != block.options().size()) return false;
        for (int index = 0; index < answer.size(); index++) {
            if (!answer.get(index).isInt() || answer.get(index).asInt() != index) return false;
        }
        return true;
    }

    private static Set<Integer> positions(String answerJson) {
        JsonNode answer = read(answerJson);
        if (answer == null || !answer.isArray()) return null;
        Set<Integer> positions = new HashSet<>();
        for (JsonNode item : answer) {
            if (!item.isInt()) return null;
            positions.add(item.asInt());
        }
        return positions;
    }

    private static JsonNode read(String answerJson) {
        if (answerJson == null) return null;
        try {
            return JSON.readTree(answerJson);
        } catch (JsonProcessingException unreadable) {
            return null;
        }
    }

    private static String normalize(String text) {
        return text.strip().replaceAll("\\s+", " ").toLowerCase(Locale.ROOT);
    }
}
