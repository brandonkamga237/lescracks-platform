package com.brandonkamga.lescracks.exam.domain.model;

import java.util.ArrayList;
import java.util.List;

/**
 * One piece of an exam: something to read, or something to answer. A single shape for every type,
 * each using the fields it needs: {@code options} are the choices of a quiz, the lines to inspect,
 * or the stages to order (stored in the right order); {@code correct} points at the right options.
 */
public record Block(String id,
                    BlockType type,
                    String prompt,
                    int points,
                    List<String> options,
                    List<Integer> correct,
                    String answerKey,
                    String language,
                    List<CodeFile> files,
                    boolean pasteBlocked) {

    public Block {
        id = id == null ? "" : id.strip();
        prompt = prompt == null ? "" : prompt.strip();
        options = options == null ? List.of() : List.copyOf(options);
        correct = correct == null ? List.of() : List.copyOf(correct);
        answerKey = answerKey == null ? "" : answerKey.strip();
        language = language == null ? "" : language.strip();
        files = files == null ? List.of() : List.copyOf(files);
    }

    Block worthNothing() {
        return new Block(id, type, prompt, 0, options, correct, answerKey, language, files, pasteBlocked);
    }

    /** What stops this block from being published, each sentence naming where it is. */
    List<String> problems(String where) {
        List<String> problems = new ArrayList<>();
        if (prompt.isEmpty()) problems.add(where + " : l’énoncé est vide.");
        if (points < 0) problems.add(where + " : les points ne peuvent pas être négatifs.");
        if (!type.canScore() && points > 0) problems.add(where + " : ce bloc ne peut pas porter de points.");
        if (type.mustScore() && points == 0) problems.add(where + " : une question doit porter des points.");
        switch (type) {
            case QUIZ, SPOT -> {
                if (options.size() < 2) problems.add(where + " : il faut au moins deux propositions.");
                if (correct.isEmpty() || correct.stream().anyMatch(index -> index < 0 || index >= options.size())) {
                    problems.add(where + " : indique la ou les bonnes réponses.");
                }
            }
            case ORDER -> {
                if (options.size() < 2) problems.add(where + " : il faut au moins deux étapes à ordonner.");
            }
            case SHORT -> {
                if (answerKey.isEmpty()) problems.add(where + " : donne la clé de la réponse attendue.");
            }
            default -> {
                // Nothing more to check: the prompt says what is asked.
            }
        }
        // A code to inspect has blank lines; a choice or a stage cannot be blank.
        if (type != BlockType.SPOT && options.stream().anyMatch(String::isBlank)) problems.add(where + " : une proposition est vide.");
        return problems;
    }
}
