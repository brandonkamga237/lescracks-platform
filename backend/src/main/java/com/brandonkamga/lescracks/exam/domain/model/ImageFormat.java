package com.brandonkamga.lescracks.exam.domain.model;

import java.util.Arrays;
import java.util.Optional;

/**
 * The pictures a subject may hold. The format is read from the bytes, never from what the
 * sender claims: these files are served back to browsers, and an SVG or a page dressed up as a
 * picture must not get in.
 */
public enum ImageFormat {

    PNG("image/png", "png", 0x89, 'P', 'N', 'G'),
    JPEG("image/jpeg", "jpg", 0xFF, 0xD8, 0xFF),
    GIF("image/gif", "gif", 'G', 'I', 'F', '8'),
    WEBP("image/webp", "webp", 'R', 'I', 'F', 'F');

    private final String contentType;
    private final String extension;
    private final byte[] signature;

    ImageFormat(String contentType, String extension, int... signature) {
        this.contentType = contentType;
        this.extension = extension;
        this.signature = new byte[signature.length];
        for (int i = 0; i < signature.length; i++) this.signature[i] = (byte) signature[i];
    }

    public String contentType() {
        return contentType;
    }

    public String extension() {
        return extension;
    }

    public static Optional<ImageFormat> of(byte[] content) {
        return Arrays.stream(values()).filter(format -> format.opens(content)).findFirst();
    }

    private boolean opens(byte[] content) {
        if (content.length < 12 || !Arrays.equals(content, 0, signature.length, signature, 0, signature.length)) return false;
        // RIFF also wraps sounds and videos: a WebP says so eight bytes in.
        return this != WEBP || new String(content, 8, 4, java.nio.charset.StandardCharsets.US_ASCII).equals("WEBP");
    }
}
