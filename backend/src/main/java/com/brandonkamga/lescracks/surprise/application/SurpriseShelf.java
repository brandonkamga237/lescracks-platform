package com.brandonkamga.lescracks.surprise.application;

import com.brandonkamga.lescracks.shared.exception.NotFoundException;
import com.brandonkamga.lescracks.storage.domain.PrivateStorage;
import com.brandonkamga.lescracks.storage.domain.StorageService;
import com.brandonkamga.lescracks.surprise.domain.model.SurpriseItem;
import com.brandonkamga.lescracks.taxonomy.application.TaxonomyService;
import com.brandonkamga.lescracks.taxonomy.domain.model.Category;

import java.util.List;
import java.util.Map;
import java.util.Objects;

/** Hands items out, for the visitors and for the team's preview alike. It asks nobody who they are: its callers did. */
public class SurpriseShelf {

    private final TaxonomyService taxonomy;
    private final PrivateStorage storage;

    public SurpriseShelf(TaxonomyService taxonomy, PrivateStorage storage) {
        this.taxonomy = taxonomy;
        this.storage = storage;
    }

    List<CollectionItem> named(List<SurpriseItem> items) {
        List<Long> ids = items.stream().map(item -> item.details().categoryId()).filter(Objects::nonNull).distinct().toList();
        Map<Long, Category> domains = ids.isEmpty() ? Map.of() : taxonomy.findCategories(ids);
        return items.stream().map(item -> {
            Category domain = item.details().categoryId() == null ? null : domains.get(item.details().categoryId());
            return new CollectionItem(item, domain == null ? null : domain.getName());
        }).toList();
    }

    StorageService.StoredObject cover(SurpriseItem item) {
        if (item.coverKey() == null) throw new NotFoundException("Couverture", "ressource", item.id());
        return storage.read(item.coverKey()).orElseThrow(() -> new NotFoundException("Couverture", "ressource", item.id()));
    }

    ItemFile file(SurpriseItem item) {
        String name = CollectionArchive.clean(item.details().title()) + "." + item.file().format().extension();
        return new ItemFile(name, item.file().format().contentType(), storage.read(item.file().key())
                .orElseThrow(() -> new NotFoundException("Fichier", "ressource", item.id())));
    }

    CollectionArchive archive(List<CollectionItem> collection) {
        CollectionArchive archive = CollectionArchive.of(collection, storage);
        if (archive.isEmpty()) throw new NotFoundException("Collection", "contenu", "vide");
        return archive;
    }
}
