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
