package com.brandonkamga.lescracks.surprise.domain.model;

import com.brandonkamga.lescracks.shared.exception.BadRequestException;

import java.util.Arrays;
import java.util.Locale;
import java.util.stream.Collectors;

/** The files that can be given. The first bytes must match the name: a renamed program is not a book. */
public enum FileFormat {
    PDF("application/pdf", "%PDF-"),
    EPUB("application/epub+zip", "PK\u0003\u0004"),
    DOCX("application/vnd.openxmlformats-officedocument.wordprocessingml.document", "PK\u0003\u0004"),
    PPTX("application/vnd.openxmlformats-officedocument.presentationml.presentation", "PK\u0003\u0004"),
    XLSX("application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", "PK\u0003\u0004"),
    ZIP("application/zip", "PK\u0003\u0004");

    public static final int SIGNATURE_LENGTH = 5;

    private final String contentType;
    private final String signature;

    FileFormat(String contentType, String signature) {
        this.contentType = contentType;
        this.signature = signature;
    }

    public String contentType() {
        return contentType;
    }

    public String extension() {
        return name().toLowerCase(Locale.ROOT);
    }

    public static FileFormat of(String fileName, byte[] firstBytes) {
        String extension = fileName == null ? "" : fileName.substring(fileName.lastIndexOf('.') + 1).toUpperCase(Locale.ROOT);
        FileFormat format = Arrays.stream(values()).filter(known -> known.name().equals(extension)).findFirst()
                .orElseThrow(() -> new BadRequestException("Ce format n'est pas accepté. Envoie un fichier "
                        + Arrays.stream(values()).map(FileFormat::name).collect(Collectors.joining(", ")) + "."));
        for (int at = 0; at < format.signature.length(); at++) {
            if (at >= firstBytes.length || firstBytes[at] != (byte) format.signature.charAt(at)) {
                throw new BadRequestException("Le contenu de ce fichier ne correspond pas à son extension ." + format.extension() + ".");
            }
        }
        return format;
    }
}
