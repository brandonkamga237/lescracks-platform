package com.brandonkamga.lescracks.surprise.application;

import com.brandonkamga.lescracks.shared.exception.BadRequestException;
import com.brandonkamga.lescracks.shared.exception.NotFoundException;
import com.brandonkamga.lescracks.storage.domain.LargeUpload;
import com.brandonkamga.lescracks.storage.domain.PrivateStorage;
import com.brandonkamga.lescracks.storage.domain.StorageService;
import com.brandonkamga.lescracks.storage.domain.Upload;
import com.brandonkamga.lescracks.surprise.domain.model.FileFormat;
import com.brandonkamga.lescracks.surprise.domain.model.GivenFile;
import com.brandonkamga.lescracks.surprise.domain.model.ItemDetails;
import com.brandonkamga.lescracks.surprise.domain.model.SurpriseItem;
import com.brandonkamga.lescracks.surprise.domain.port.SurpriseItemStore;
import com.brandonkamga.lescracks.taxonomy.application.TaxonomyService;

import java.io.IOException;
import java.io.InputStream;
import java.time.Clock;
import java.util.Arrays;
import java.util.List;
import java.util.Set;
import java.util.zip.CRC32;

public class SurprisePreparationServiceImpl implements SurprisePreparationService {

    static final long MAX_FILE = 95L * 1024 * 1024;
    private static final int MAX_COVER = 5 * 1024 * 1024;
    private static final Set<String> COVER_TYPES = Set.of("image/jpeg", "image/png", "image/webp");

    private final SurpriseItemStore items;
    private final SurpriseShelf shelf;
    private final TaxonomyService taxonomy;
    private final PrivateStorage storage;
    private final Clock clock;

    public SurprisePreparationServiceImpl(SurpriseItemStore items, SurpriseShelf shelf, TaxonomyService taxonomy, PrivateStorage storage, Clock clock) {
        this.items = items;
        this.shelf = shelf;
        this.taxonomy = taxonomy;
        this.storage = storage;
        this.clock = clock;
    }

    @Override
    public List<CollectionItem> list() {
        return shelf.named(items.list());
    }

    @Override
    public CollectionItem add(LargeUpload file) {
        GivenFile kept = keep(file);
        return named(items.add(SurpriseItem.from(file.originalName(), kept, clock.instant())));
    }

    @Override
    public CollectionItem edit(Long id, ItemDetails details) {
        if (details.categoryId() != null) taxonomy.requireCategory(details.categoryId());
        return saved(require(id).edited(details, clock.instant()));
    }

    @Override
    public CollectionItem replaceFile(Long id, LargeUpload file) {
        SurpriseItem item = require(id);
        CollectionItem changed = saved(item.withFile(keep(file), clock.instant()));
        // The row goes first: a file left behind is harmless, a row whose file is gone is not.
        storage.delete(item.file().key());
        return changed;
    }

    @Override
    public CollectionItem changeCover(Long id, Upload image) {
        SurpriseItem item = require(id);
        if (image == null || image.isEmpty()) throw new BadRequestException("Aucune image n'a été envoyée.");
        if (image.contentType() == null || !COVER_TYPES.contains(image.contentType())) throw new BadRequestException("La couverture est une image JPG, PNG ou WebP.");
        if (image.content().length > MAX_COVER) throw new BadRequestException("La couverture ne doit pas dépasser 5 Mo.");
        return withCover(item, storage.store(image.originalName(), image.content(), image.contentType()));
    }

    @Override
    public CollectionItem removeCover(Long id) {
        return withCover(require(id), null);
    }

    @Override
    public CollectionItem publish(Long id, boolean published) {
        return saved(require(id).shown(published, clock.instant()));
    }

    @Override
    public void reorder(List<Long> ids) {
        items.reorder(ids);
    }

    @Override
    public void remove(Long id) {
        SurpriseItem item = require(id);
        items.delete(id);
        storage.delete(item.file().key());
        if (item.coverKey() != null) storage.delete(item.coverKey());
    }

    @Override
    public List<Long> listBroken() {
        return items.list().stream()
                .filter(item -> !storage.exists(item.file().key()) || (item.coverKey() != null && !storage.exists(item.coverKey())))
                .map(SurpriseItem::id).toList();
    }

    @Override
    public StorageService.StoredObject cover(Long id) {
        return shelf.cover(require(id));
    }

    @Override
    public ItemFile file(Long id) {
        return shelf.file(require(id));
    }

    @Override
    public CollectionArchive archive() {
        return shelf.archive(shelf.named(items.listPublished()));
    }

    private CollectionItem withCover(SurpriseItem item, String key) {
        CollectionItem changed = saved(item.withCover(key, clock.instant()));
        if (item.coverKey() != null) storage.delete(item.coverKey());
        return changed;
    }

    /** Read once to check it and take its checksum, then once more on its way to the storage. */
    private GivenFile keep(LargeUpload file) {
        if (file == null) throw new BadRequestException("Aucun fichier n'a été envoyé.");
        if (file.size() > MAX_FILE) throw new BadRequestException("Un fichier ne doit pas dépasser 95 Mo.");
        try {
            FileFormat format;
            CRC32 checksum = new CRC32();
            try (InputStream content = file.open()) {
                byte[] buffer = new byte[64 * 1024];
                int read = content.readNBytes(buffer, 0, buffer.length);
                format = FileFormat.of(file.originalName(), Arrays.copyOf(buffer, Math.min(read, FileFormat.SIGNATURE_LENGTH)));
                for (; read > 0; read = content.readNBytes(buffer, 0, buffer.length)) checksum.update(buffer, 0, read);
            }
            try (InputStream content = file.open()) {
                String key = storage.store(file.originalName(), content, file.size(), format.contentType());
                return new GivenFile(key, format, file.size(), checksum.getValue());
            }
        } catch (IOException unreadable) {
            throw new BadRequestException("Le fichier envoyé n'a pas pu être lu.");
        }
    }

    private SurpriseItem require(Long id) {
        return items.find(id).orElseThrow(() -> new NotFoundException("Ressource", "id", id));
    }

    private CollectionItem saved(SurpriseItem item) {
        items.update(item);
        return named(item);
    }

    private CollectionItem named(SurpriseItem item) {
        return shelf.named(List.of(item)).get(0);
    }
}
