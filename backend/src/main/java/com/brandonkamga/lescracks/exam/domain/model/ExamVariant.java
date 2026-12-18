package com.brandonkamga.lescracks.exam.domain.model;

import com.brandonkamga.lescracks.shared.exception.BadRequestException;

import java.time.Instant;
import java.util.Collection;
import java.util.Collections;
import java.util.List;
import java.util.Map;
import java.util.TreeMap;
import java.util.regex.Pattern;

/**
 * The file one candidate works from, and the answer expected from that file for each short answer.
 * {@code fileKey} is empty for an exam that hands out no file.
 */
public record ExamVariant(Long id,
                          Long examId,
                          String label,
                          String fileKey,
                          String fileName,
                          long fileSize,
                          Map<String, String> answers,
                          Instant createdAt) {

    public static final int MAX_FILE_BYTES = 25 * 1024 * 1024;
    private static final int MAX_ANSWERS = 50;
    private static final Pattern LABEL = Pattern.compile("[\\p{L}\\p{N}][\\p{L}\\p{N} ._-]{0,59}");
    private static final Pattern KEY = Pattern.compile("[a-z0-9_]{1,100}");

    public ExamVariant {
        label = label == null ? "" : label.strip();
        answers = answers == null ? Map.of() : Collections.unmodifiableMap(new TreeMap<>(answers));
    }

    /**
     * A new variant, checked: what is wrong is said in the words of whoever imports it. The file is
     * only described here; {@link #kept} says where it was put.
     */
    public static ExamVariant create(Long examId, String label, String fileName, long fileSize,
                                     Map<String, String> answers, Instant now) {
        ExamVariant variant = new ExamVariant(null, examId, label, null, fileName, fileSize, answers, now);
        if (!LABEL.matcher(variant.label).matches()) {
            throw new BadRequestException("Le nom d’une variante tient en 60 caractères : des lettres, des chiffres, des espaces, des points ou des tirets.");
        }
        if (variant.answers.size() > MAX_ANSWERS) throw new BadRequestException("Une variante porte 50 réponses au plus.");
        variant.answers.forEach((key, value) -> {
            if (!KEY.matcher(key).matches()) {
                throw new BadRequestException("La clé « " + key + " » ne convient pas : des minuscules, des chiffres et des tirets bas, 100 au plus.");
            }
            if (value == null || value.isBlank() || value.length() > 500) {
                throw new BadRequestException("La réponse attendue de « " + key + " » est vide ou dépasse 500 caractères.");
            }
        });
        return variant;
    }

    public boolean hasFile() {
        return fileKey != null;
    }

    public ExamVariant kept(String key) {
        return new ExamVariant(id, examId, label, key, fileName, fileSize, answers, createdAt);
    }

    /** The keys the exam asks for and this variant does not answer. */
    public List<String> missing(Collection<String> keys) {
        return keys.stream().filter(key -> !answers.containsKey(key)).sorted().toList();
    }
}
