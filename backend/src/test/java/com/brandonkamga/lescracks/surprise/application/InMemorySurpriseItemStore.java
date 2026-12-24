package com.brandonkamga.lescracks.surprise.application;

import com.brandonkamga.lescracks.surprise.domain.model.SurpriseItem;
import com.brandonkamga.lescracks.surprise.domain.port.SurpriseItemStore;

import java.util.ArrayList;
import java.util.Collection;
import java.util.List;
import java.util.Optional;

/** Items are immutable: keeping them in a list copies like a database would. */
class InMemorySurpriseItemStore implements SurpriseItemStore {

    private final List<SurpriseItem> rows = new ArrayList<>();
    private long nextId = 1;

    @Override
    public List<SurpriseItem> list() {
        return List.copyOf(rows);
    }

    @Override
    public List<SurpriseItem> listPublished() {
        return rows.stream().filter(SurpriseItem::published).toList();
    }

    @Override
    public Optional<SurpriseItem> find(Long id) {
        return rows.stream().filter(item -> item.id().equals(id)).findFirst();
    }

    @Override
    public SurpriseItem add(SurpriseItem item) {
        SurpriseItem stored = new SurpriseItem(nextId++, item.details(), item.coverKey(), item.file(), rows.size() + 1, item.published(),
                0, item.createdAt(), item.updatedAt());
        rows.add(stored);
        return stored;
    }

    @Override
    public void update(SurpriseItem item) {
        rows.replaceAll(row -> row.id().equals(item.id()) ? item : row);
    }

    @Override
    public void delete(Long id) {
        rows.removeIf(row -> row.id().equals(id));
    }

    @Override
    public void reorder(List<Long> ids) {
        rows.sort((a, b) -> Integer.compare(rank(ids, a), rank(ids, b)));
    }

    private static int rank(List<Long> ids, SurpriseItem item) {
        int at = ids.indexOf(item.id());
        return at < 0 ? Integer.MAX_VALUE : at;
    }

    @Override
    public void countDownload(Collection<Long> ids) {
        rows.replaceAll(row -> ids.contains(row.id())
                ? new SurpriseItem(row.id(), row.details(), row.coverKey(), row.file(), row.position(), row.published(), row.downloads() + 1, row.createdAt(), row.updatedAt())
                : row);
    }
}
