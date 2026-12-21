package com.brandonkamga.lescracks.exam.api.dto;

import com.fasterxml.jackson.databind.JsonNode;

/** The answer to one question, in the shape its type asks: a list of positions, a text, or files by name. Null clears it. */
public record AnswerRequest(JsonNode answer) {

    public String asJson() {
        return answer == null || answer.isNull() ? null : answer.toString();
    }
}
