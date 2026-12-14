package com.brandonkamga.lescracks.storage.api;

import com.brandonkamga.lescracks.shared.exception.NotFoundException;
import com.brandonkamga.lescracks.storage.domain.StorageService;

import jakarta.servlet.http.HttpServletResponse;
import org.springframework.http.CacheControl;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.io.IOException;
import java.io.InputStream;
import java.time.Duration;
import java.util.Optional;

/**
 * Serves uploaded objects back to readers and to the SPA. Objects are identified by
 * their storage key; the caller never builds a direct MinIO URL.
 */
@RestController
@RequestMapping("/api/files")
public class FilesController {
    // A key is drawn at random for each upload, so what it names never changes. Without this
    // header the security chain forbids caching and every cover is downloaded again each visit.
    private static final String CACHE_FOR_GOOD =
            CacheControl.maxAge(Duration.ofDays(365)).cachePublic().immutable().getHeaderValue();

    private final StorageService storage;

    public FilesController(StorageService storage) {
        this.storage = storage;
    }

    @GetMapping("/{key}")
    public void download(@PathVariable String key, HttpServletResponse response) throws IOException {
        Optional<StorageService.StoredObject> stored = storage.read(key);
        if (stored.isEmpty()) throw new NotFoundException("Fichier", "clé", key);

        StorageService.StoredObject object = stored.get();
        response.setHeader(HttpHeaders.CACHE_CONTROL, CACHE_FOR_GOOD);
        response.setContentType(object.contentType() != null ? object.contentType() : MediaType.APPLICATION_OCTET_STREAM_VALUE);
        response.setContentLengthLong(object.size());
        try (InputStream in = object.content(); var out = response.getOutputStream()) {
            in.transferTo(out);
        }
    }
}
