package com.brandonkamga.lescracks.surprise.api;

import com.brandonkamga.lescracks.shared.exception.ConflictException;
import com.brandonkamga.lescracks.storage.domain.StorageService;
import com.brandonkamga.lescracks.surprise.application.CollectionArchive;
import com.brandonkamga.lescracks.surprise.application.ItemFile;

import jakarta.servlet.http.HttpServletResponse;
import org.springframework.http.ContentDisposition;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;

import java.io.IOException;
import java.io.InputStream;
import java.nio.charset.StandardCharsets;
import java.util.concurrent.Semaphore;

/** Writes a cover, a file or the archive on a response, as streams, for the visitors and the team alike. */
final class Deliveries {

    private static final String NAME = "LesCracks, Noël 2026.zip";
    /** An archive holds a request thread for as long as it downloads: the rest of the site must keep its own. */
    private static final Semaphore ARCHIVES = new Semaphore(60);

    private Deliveries() {
    }

    static void cover(StorageService.StoredObject cover, HttpServletResponse response) throws IOException {
        response.setHeader(HttpHeaders.CACHE_CONTROL, "private, max-age=3600");
        send(cover, cover.contentType(), response);
    }

    static void file(ItemFile file, HttpServletResponse response) throws IOException {
        attach(file.name(), response);
        send(file.content(), file.contentType(), response);
    }

    static void archive(CollectionArchive archive, HttpServletResponse response) throws IOException {
        if (!ARCHIVES.tryAcquire()) {
            throw new ConflictException("Beaucoup de monde télécharge toute la collection en ce moment. Réessaie dans quelques minutes, ou prends les ressources une par une.");
        }
        try {
            attach(NAME, response);
            response.setContentType("application/zip");
            response.setContentLengthLong(archive.size());
            // Sent as it is built: the proxy must not write hundreds of megabytes on its disk first.
            response.setHeader("X-Accel-Buffering", "no");
            archive.writeTo(response.getOutputStream());
        } finally {
            ARCHIVES.release();
        }
    }

    private static void attach(String name, HttpServletResponse response) {
        response.setHeader(HttpHeaders.CACHE_CONTROL, "private, no-store");
        response.setHeader(HttpHeaders.CONTENT_DISPOSITION, ContentDisposition.attachment().filename(name, StandardCharsets.UTF_8).build().toString());
    }

    private static void send(StorageService.StoredObject object, String contentType, HttpServletResponse response) throws IOException {
        response.setContentType(contentType != null ? contentType : MediaType.APPLICATION_OCTET_STREAM_VALUE);
        response.setContentLengthLong(object.size());
        try (InputStream content = object.content(); var out = response.getOutputStream()) {
            content.transferTo(out);
        }
    }
}
