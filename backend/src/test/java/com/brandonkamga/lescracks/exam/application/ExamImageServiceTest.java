package com.brandonkamga.lescracks.exam.application;

import com.brandonkamga.lescracks.shared.exception.BadRequestException;
import com.brandonkamga.lescracks.shared.exception.NotFoundException;
import com.brandonkamga.lescracks.storage.domain.PrivateStorage;
import com.brandonkamga.lescracks.storage.domain.StorageService;
import com.brandonkamga.lescracks.storage.domain.Upload;

import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import java.io.ByteArrayInputStream;
import java.io.InputStream;
import java.util.HashMap;
import java.util.Map;
import java.util.Optional;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

class ExamImageServiceTest {

    private static final byte[] PNG = {(byte) 0x89, 'P', 'N', 'G', 13, 10, 26, 10, 0, 0, 0, 13};

    private final Map<String, String> stored = new HashMap<>();

    private final ExamImageService images = new ExamImageServiceImpl(new PrivateStorage() {
        @Override
        public String store(String originalName, byte[] content, String contentType) {
            String key = UUID.randomUUID() + originalName.substring(originalName.indexOf('.'));
            stored.put(key, contentType);
            return key;
        }

        @Override
        public String store(String originalName, InputStream content, long size, String contentType) {
            throw new UnsupportedOperationException("the exams send their files whole");
        }

        @Override
        public boolean exists(String key) {
            return stored.containsKey(key);
        }

        @Override
        public Optional<StorageService.StoredObject> read(String key) {
            return Optional.ofNullable(stored.get(key))
                    .map(type -> new StorageService.StoredObject(new ByteArrayInputStream(PNG), type, PNG.length));
        }

        @Override
        public void delete(String key) {
            stored.remove(key);
        }
    });

    @Test
    @DisplayName("the format comes from the bytes, whatever the sender claims")
    void formatFromBytes() {
        String key = images.add(new Upload("photo.svg", "image/svg+xml", PNG));

        assertThat(key).endsWith(".png");
        assertThat(images.require(key).contentType()).isEqualTo("image/png");
    }

    @Test
    @DisplayName("anything that is not a PNG, JPEG, GIF or WebP is refused")
    void onlyPictures() {
        byte[] page = "<svg onload=alert(1)></svg>".getBytes();

        assertThatThrownBy(() -> images.add(new Upload("a.png", "image/png", page)))
                .isInstanceOf(BadRequestException.class);
        byte[] sound = "RIFF0000WAVEfmt ".getBytes();
        assertThatThrownBy(() -> images.add(new Upload("a.webp", "image/webp", sound)))
                .isInstanceOf(BadRequestException.class);
        assertThat(stored).isEmpty();
    }

    @Test
    @DisplayName("a picture over 5 MB is refused")
    void tooHeavy() {
        byte[] heavy = new byte[5 * 1024 * 1024 + 1];
        System.arraycopy(PNG, 0, heavy, 0, PNG.length);

        assertThatThrownBy(() -> images.add(new Upload("a.png", "image/png", heavy)))
                .isInstanceOf(BadRequestException.class).hasMessageContaining("5 Mo");
    }

    @Test
    @DisplayName("an unknown or malformed key is not found")
    void unknownKey() {
        assertThatThrownBy(() -> images.require(UUID.randomUUID() + ".png")).isInstanceOf(NotFoundException.class);
        assertThatThrownBy(() -> images.require("../secret")).isInstanceOf(NotFoundException.class);
    }
}
