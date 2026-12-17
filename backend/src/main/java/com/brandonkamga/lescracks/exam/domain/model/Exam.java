package com.brandonkamga.lescracks.exam.domain.model;

import com.brandonkamga.lescracks.shared.exception.BadRequestException;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.Instant;

/** An exam as it is known from one version to the next: its address and its name. */
@Data
@Builder(toBuilder = true)
@NoArgsConstructor
@AllArgsConstructor
public class Exam {
    private Long id;
    private String slug;
    private String title;
    private Instant createdAt;
    private Instant updatedAt;

    public void rename(String title, Instant now) {
        this.title = requireTitle(title);
        this.updatedAt = now;
    }

    public static String requireTitle(String title) {
        String cleaned = title == null ? "" : title.strip();
        if (cleaned.isEmpty()) throw new BadRequestException("Donne un titre à l’examen.");
        if (cleaned.length() > 200) throw new BadRequestException("Le titre dépasse 200 caractères.");
        return cleaned;
    }
}
