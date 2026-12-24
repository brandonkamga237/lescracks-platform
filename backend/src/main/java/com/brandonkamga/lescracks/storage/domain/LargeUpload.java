package com.brandonkamga.lescracks.storage.domain;

import java.io.IOException;
import java.io.InputStream;

/** A file sent with a form and too large to be held in memory: it is opened each time it must be read. */
public record LargeUpload(String originalName, long size, Source source) {

    public InputStream open() throws IOException {
        return source.open();
    }

    @FunctionalInterface
    public interface Source {
        InputStream open() throws IOException;
    }
}
