package com.brandonkamga.lescracks.surprise.domain;

import com.brandonkamga.lescracks.shared.exception.BadRequestException;
import com.brandonkamga.lescracks.surprise.domain.model.FileFormat;

import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import java.nio.charset.StandardCharsets;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

class FileFormatTest {

    @Test
    @DisplayName("a file is known by its extension and its first bytes")
    void known() {
        assertThat(FileFormat.of("Livre.PDF", "%PDF-".getBytes(StandardCharsets.US_ASCII))).isEqualTo(FileFormat.PDF);
        assertThat(FileFormat.of("livre.epub", new byte[]{'P', 'K', 3, 4, 20})).isEqualTo(FileFormat.EPUB);
    }

    @Test
    @DisplayName("a renamed program, an unknown format or an empty file is refused")
    void refused() {
        assertThatThrownBy(() -> FileFormat.of("livre.pdf", new byte[]{'M', 'Z', 0, 0, 0})).isInstanceOf(BadRequestException.class);
        assertThatThrownBy(() -> FileFormat.of("page.html", "<html".getBytes(StandardCharsets.US_ASCII))).isInstanceOf(BadRequestException.class);
        assertThatThrownBy(() -> FileFormat.of("livre.pdf", new byte[0])).isInstanceOf(BadRequestException.class);
        assertThatThrownBy(() -> FileFormat.of(null, new byte[0])).isInstanceOf(BadRequestException.class);
    }
}
