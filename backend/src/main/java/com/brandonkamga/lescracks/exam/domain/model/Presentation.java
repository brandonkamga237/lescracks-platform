package com.brandonkamga.lescracks.exam.domain.model;

import java.util.ArrayList;
import java.util.List;

/**
 * What is read before deciding to sit the exam. {@code skills} are the sentences the certificate
 * will carry; {@code environment} and {@code setupCheck} say where the work is done and how to
 * make sure the machine is ready. {@code cover} is the public address of the picture that announces
 * it; empty means a drawn one.
 */
public record Presentation(String summary,
                           List<String> skills,
                           String prerequisites,
                           String references,
                           String environment,
                           String setupCheck,
                           String cover) {

    public Presentation {
        summary = text(summary);
        skills = skills == null ? List.of() : skills.stream().map(Presentation::text).filter(skill -> !skill.isEmpty()).toList();
        prerequisites = text(prerequisites);
        references = text(references);
        environment = text(environment);
        setupCheck = text(setupCheck);
        cover = text(cover);
    }

    public static Presentation empty() {
        return new Presentation("", List.of(), "", "", "", "", "");
    }

    List<String> problems() {
        List<String> problems = new ArrayList<>();
        if (summary.isEmpty()) problems.add("La présentation n’a pas de résumé.");
        if (skills.isEmpty()) problems.add("Liste au moins une compétence testée.");
        return problems;
    }

    private static String text(String value) {
        return value == null ? "" : value.strip();
    }
}
