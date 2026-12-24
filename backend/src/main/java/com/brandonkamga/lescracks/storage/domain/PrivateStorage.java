package com.brandonkamga.lescracks.storage.domain;

import java.io.InputStream;
import java.util.Optional;

/**
 * Object storage for what only some people may see. Nothing kept here is reachable through
 * {@code /api/files}: whoever serves it decides who is asking.
 */
public interface PrivateStorage {

    /** Stores the bytes under a generated key and returns it. */
    String store(String originalName, byte[] content, String contentType);

    /** Same, for a file too large to be held in memory: the bytes go straight from the stream to the storage. */
    String store(String originalName, InputStream content, long size, String contentType);

    /** Whether the object is really there, without opening it. */
    boolean exists(String key);

    Optional<StorageService.StoredObject> read(String key);

    void delete(String key);
}
