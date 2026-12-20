package com.brandonkamga.lescracks.exam.domain.model;

import java.util.ArrayList;
import java.util.HashSet;
import java.util.List;
import java.util.Set;
import java.util.TreeSet;

/** What a candidate works through, in order. */
public record ExamContent(List<Step> steps) {

    public ExamContent {
        steps = steps == null ? List.of() : List.copyOf(steps);
    }

    public static ExamContent empty() {
        return new ExamContent(List.of());
    }

    /** The keys under which a variant must give the expected answer, one per short answer. */
    public Set<String> answerKeys() {
        Set<String> keys = new TreeSet<>();
        steps.stream().flatMap(step -> step.blocks().stream())
                .filter(block -> block.type() == BlockType.SHORT && !block.answerKey().isEmpty())
                .forEach(block -> keys.add(block.answerKey()));
        return keys;
    }

    /** Whether each candidate is handed a file of their own. */
    public boolean needsFile() {
        return steps.stream().flatMap(step -> step.blocks().stream()).anyMatch(block -> block.type() == BlockType.FILE);
    }

    public int totalPoints() {
        return steps.stream().mapToInt(Step::points).sum();
    }

    List<String> problems() {
        List<String> problems = new ArrayList<>();
        if (steps.isEmpty()) problems.add("L’examen n’a aucune étape.");
        for (int i = 0; i < steps.size(); i++) {
            problems.addAll(steps.get(i).problems(i + 1));
        }
        if (!steps.isEmpty() && totalPoints() == 0) problems.add("L’examen ne rapporte aucun point.");
        // Answers are kept under the block's id, so two blocks cannot share one.
        Set<String> seen = new HashSet<>();
        boolean clash = steps.stream().flatMap(step -> step.blocks().stream())
                .anyMatch(block -> block.id().isEmpty() || !seen.add(block.id()));
        if (clash) problems.add("Deux blocs ont le même identifiant, ou un bloc n’en a pas.");
        return problems;
    }
}
