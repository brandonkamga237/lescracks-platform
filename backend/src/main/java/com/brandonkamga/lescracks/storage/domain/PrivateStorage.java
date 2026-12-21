package com.brandonkamga.lescracks.storage.domain;

import java.util.Optional;

/**
 * Object storage for what only some people may see. Nothing kept here is reachable through
 * {@code /api/files}: whoever serves it decides who is asking.
 */
public interface PrivateStorage {

    /** Stores the bytes under a generated key and returns it. */
    String store(String originalName, byte[] content, String contentType);

    Optional<StorageService.StoredObject> read(String key);

    void delete(String key);
}
