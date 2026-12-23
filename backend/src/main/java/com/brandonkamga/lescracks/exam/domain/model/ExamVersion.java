package com.brandonkamga.lescracks.exam.domain.model;

import com.brandonkamga.lescracks.shared.exception.BadRequestException;
import com.brandonkamga.lescracks.shared.exception.ConflictException;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.Instant;
import java.util.ArrayList;
import java.util.List;
import java.util.Set;

/**
 * One state of an exam. A draft may be incomplete; publishing checks it, after which it never
 * changes again: the next edit starts another version.
 */
@Data
@Builder(toBuilder = true)
@NoArgsConstructor
@AllArgsConstructor
public class ExamVersion {
    private Long id;
    private Long examId;
    private int number;

    @Builder.Default
    private VersionStatus status = VersionStatus.DRAFT;

    @Builder.Default
    private Presentation presentation = Presentation.empty();

    @Builder.Default
    private ExamRules rules = ExamRules.defaults();

    @Builder.Default
    private ExamContent content = ExamContent.empty();

    private Instant publishedAt;
    private Instant updatedAt;

    public static ExamVersion draft(Long examId, int number, Instant now) {
        return ExamVersion.builder().examId(examId).number(number).updatedAt(now).build();
    }

    public void write(Presentation presentation, ExamRules rules, ExamContent content, Instant now) {
        if (status != VersionStatus.DRAFT) throw new ConflictException("Une version publiée ne se modifie pas.");
        this.presentation = presentation;
        this.rules = rules;
        this.content = content;
        this.updatedAt = now;
    }

    /** This version as it is scored once some of its questions were withdrawn; the version itself stays as published. */
    public ExamVersion without(Set<String> withdrawn) {
        if (withdrawn.isEmpty()) return this;
        return toBuilder().content(new ExamContent(content.steps().stream().map(step -> step.without(withdrawn)).toList())).build();
    }

    /** The questions that take points, in order. */
    public List<String> scoredQuestions() {
        return content.steps().stream().flatMap(step -> step.blocks().stream())
                .filter(block -> block.type().canScore() && block.points() > 0).map(Block::id).toList();
    }

    public void publish(Instant now) {
        if (status != VersionStatus.DRAFT) throw new ConflictException("Cette version est déjà publiée.");
        List<String> problems = new ArrayList<>(presentation.problems());
        problems.addAll(rules.problems());
        problems.addAll(content.problems());
        if (!problems.isEmpty()) throw new BadRequestException(String.join("\n", problems));
        status = VersionStatus.PUBLISHED;
        publishedAt = now;
        updatedAt = now;
    }
}
