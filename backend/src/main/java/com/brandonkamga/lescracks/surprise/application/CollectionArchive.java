package com.brandonkamga.lescracks.surprise.application;

import com.brandonkamga.lescracks.surprise.domain.model.SurpriseItem;
import com.brandonkamga.lescracks.storage.domain.PrivateStorage;
import com.brandonkamga.lescracks.storage.domain.StorageService;

import java.io.FilterOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.nio.charset.StandardCharsets;
import java.time.Instant;
import java.util.ArrayList;
import java.util.HashSet;
import java.util.List;
import java.util.Locale;
import java.util.Set;
import java.util.zip.ZipEntry;
import java.util.zip.ZipOutputStream;

/**
 * The whole collection as one ZIP, written straight from the storage to the visitor: one file is
 * open at a time and nothing is kept in memory. Books hardly compress, so they are stored as they
 * are, which also makes the size of the archive known before its first byte.
 */
public final class CollectionArchive {

    private static final int LOCAL_HEADER = 30;
    private static final int CENTRAL_HEADER = 46;
    private static final int END_RECORD = 22;
    private static final int BUFFER = 64 * 1024;

    private final List<Entry> entries;
    private final PrivateStorage storage;

    private record Entry(String name, SurpriseItem item) {
    }

    private CollectionArchive(List<Entry> entries, PrivateStorage storage) {
        this.entries = entries;
        this.storage = storage;
    }

    /** One folder per domain. An item whose file is gone is left out rather than breaking the archive for everyone. */
    public static CollectionArchive of(List<CollectionItem> collection, PrivateStorage storage) {
        List<Entry> entries = new ArrayList<>();
        Set<String> taken = new HashSet<>();
        for (CollectionItem given : collection) {
            if (!storage.exists(given.item().file().key())) continue;
            String folder = given.domain() == null ? "" : clean(given.domain()) + "/";
            String title = clean(given.item().details().title());
            String extension = "." + given.item().file().format().extension();
            String name = folder + title + extension;
            for (int copy = 2; !taken.add(name.toLowerCase(Locale.ROOT)); copy++) name = folder + title + " (" + copy + ")" + extension;
            entries.add(new Entry(name, given.item()));
        }
        return new CollectionArchive(entries, storage);
    }

    public boolean isEmpty() {
        return entries.isEmpty();
    }

    public List<Long> itemIds() {
        return entries.stream().map(entry -> entry.item().id()).toList();
    }

    /** The exact number of bytes {@link #writeTo} sends: a browser can then show how far the download is. */
    public long size() {
        long size = END_RECORD;
        for (Entry entry : entries) {
            int name = entry.name().getBytes(StandardCharsets.UTF_8).length;
            size += LOCAL_HEADER + name + entry.item().file().size() + CENTRAL_HEADER + name;
        }
        return size;
    }

    public void writeTo(OutputStream out) throws IOException {
        // The response is closed by whoever opened it, whatever happens to the archive.
        ZipOutputStream zip = new ZipOutputStream(new KeptOpen(out), StandardCharsets.UTF_8);
        zip.setMethod(ZipOutputStream.STORED);
        byte[] buffer = new byte[BUFFER];
        for (Entry entry : entries) {
            StorageService.StoredObject stored = storage.read(entry.item().file().key())
                    .orElseThrow(() -> new IOException("File of item " + entry.item().id() + " vanished while the archive was sent"));
            ZipEntry header = new ZipEntry(entry.name());
            header.setMethod(ZipEntry.STORED);
            header.setSize(entry.item().file().size());
            header.setCompressedSize(entry.item().file().size());
            header.setCrc(entry.item().file().crc32());
            header.setTime(Instant.now().toEpochMilli());
            try (InputStream content = stored.content()) {
                zip.putNextEntry(header);
                for (int read = content.read(buffer); read >= 0; read = content.read(buffer)) zip.write(buffer, 0, read);
                zip.closeEntry();
            }
        }
        zip.finish();
        zip.flush();
    }

    /** Characters Windows refuses in a file name are dropped, and a name never climbs out of its folder. */
    static String clean(String text) {
        String cleaned = text.replaceAll("[\\\\/:*?\"<>|\\p{Cntrl}]+", " ").replaceAll("\\s+", " ").strip().replaceAll("^\\.+|\\.+$", "").strip();
        if (cleaned.length() > 120) cleaned = cleaned.substring(0, 120).strip();
        return cleaned.isEmpty() ? "Sans titre" : cleaned;
    }

    private static final class KeptOpen extends FilterOutputStream {
        KeptOpen(OutputStream out) {
            super(out);
        }

        @Override
        public void write(byte[] bytes, int offset, int length) throws IOException {
            out.write(bytes, offset, length);
        }

        @Override
        public void close() throws IOException {
            flush();
        }
    }
}
