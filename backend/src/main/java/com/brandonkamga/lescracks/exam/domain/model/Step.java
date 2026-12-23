package com.brandonkamga.lescracks.exam.domain.model;

import java.util.ArrayList;
import java.util.List;
import java.util.Set;

/** A part of an exam. {@code minimumPoints} is what must be scored in it to pass; zero asks for none. */
public record Step(String title, int minimumPoints, List<Block> blocks) {

    public Step {
        title = title == null ? "" : title.strip();
        blocks = blocks == null ? List.of() : List.copyOf(blocks);
    }

    public int points() {
        return blocks.stream().mapToInt(Block::points).sum();
    }

    /** The withdrawn questions are worth nothing, and the minimum asked shrinks in proportion. */
    Step without(Set<String> withdrawn) {
        Step left = new Step(title, minimumPoints, blocks.stream().map(block -> withdrawn.contains(block.id()) ? block.worthNothing() : block).toList());
        return points() == 0 ? left : new Step(title, minimumPoints * left.points() / points(), left.blocks);
    }

    List<String> problems(int number) {
        List<String> problems = new ArrayList<>();
        String name = "Étape " + number;
        if (title.isEmpty()) problems.add(name + " : donne-lui un titre.");
        if (blocks.isEmpty()) problems.add(name + " : elle ne contient aucun bloc.");
        if (minimumPoints < 0 || minimumPoints > points()) {
            problems.add(name + " : le minimum demandé dépasse les points de l’étape.");
        }
        for (int i = 0; i < blocks.size(); i++) {
            problems.addAll(blocks.get(i).problems(name + ", bloc " + (i + 1)));
        }
        return problems;
    }
}
