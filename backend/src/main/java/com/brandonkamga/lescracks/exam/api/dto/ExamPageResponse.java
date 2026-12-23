package com.brandonkamga.lescracks.exam.api.dto;

import com.brandonkamga.lescracks.exam.application.ExamPage;
import com.brandonkamga.lescracks.exam.domain.model.Block;

import java.util.List;

/**
 * What anyone may read about an exam before signing up. The steps show their name and their points,
 * never the blocks: the questions and the expected answers stay on the server.
 */
public record ExamPageResponse(String slug, String title, String theme, List<String> tags, PresentationBody presentation,
                               RulesBody rules, List<StepOutline> steps, long participants) {

    public record StepOutline(String title, int points, int minimumPoints, int questions, boolean typed) {
    }

    public static ExamPageResponse of(ExamPage page) {
        var exam = page.exam().exam();
        var version = page.exam().version();
        return new ExamPageResponse(exam.getSlug(), exam.getTitle(), page.theme(), page.tags(), PresentationBody.of(version.getPresentation()),
                RulesBody.of(version.getRules()),
                version.getContent().steps().stream().map(step -> new StepOutline(step.title(), step.points(), step.minimumPoints(),
                        (int) step.blocks().stream().filter(block -> block.type().asksAnswer()).count(), step.blocks().stream().anyMatch(Block::pasteBlocked))).toList(),
                page.participants());
    }
}
