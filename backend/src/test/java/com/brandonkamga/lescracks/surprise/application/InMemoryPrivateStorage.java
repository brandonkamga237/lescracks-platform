package com.brandonkamga.lescracks.surprise.application;

import com.brandonkamga.lescracks.storage.domain.PrivateStorage;
import com.brandonkamga.lescracks.storage.domain.StorageService;

import java.io.ByteArrayInputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.UncheckedIOException;
import java.util.LinkedHashMap;
import java.util.Map;
import java.util.Optional;

class InMemoryPrivateStorage implements PrivateStorage {

    final Map<String, byte[]> objects = new LinkedHashMap<>();
    private int next = 1;

    @Override
    public String store(String originalName, byte[] content, String contentType) {
        String key = "key-" + next++;
        objects.put(key, content.clone());
        return key;
    }

    @Override
    public String store(String originalName, InputStream content, long size, String contentType) {
        try {
            return store(originalName, content.readAllBytes(), contentType);
        } catch (IOException failure) {
            throw new UncheckedIOException(failure);
        }
    }

    @Override
    public boolean exists(String key) {
        return objects.containsKey(key);
    }

    @Override
    public Optional<StorageService.StoredObject> read(String key) {
        return Optional.ofNullable(objects.get(key))
                .map(bytes -> new StorageService.StoredObject(new ByteArrayInputStream(bytes), "application/octet-stream", bytes.length));
    }

    @Override
    public void delete(String key) {
        objects.remove(key);
    }
}
