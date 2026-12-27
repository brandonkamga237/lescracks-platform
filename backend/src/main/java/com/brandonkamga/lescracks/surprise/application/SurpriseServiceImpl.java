package com.brandonkamga.lescracks.surprise.application;

import com.brandonkamga.lescracks.shared.exception.ForbiddenException;
import com.brandonkamga.lescracks.shared.exception.NotFoundException;
import com.brandonkamga.lescracks.shared.exception.UnauthenticatedException;
import com.brandonkamga.lescracks.storage.domain.StorageService;
import com.brandonkamga.lescracks.surprise.domain.model.EventWindow;
import com.brandonkamga.lescracks.surprise.domain.model.Phase;
import com.brandonkamga.lescracks.surprise.domain.model.SurpriseItem;
import com.brandonkamga.lescracks.surprise.domain.port.SurpriseItemStore;

import java.time.Clock;
import java.time.Instant;
import java.util.List;

public class SurpriseServiceImpl implements SurpriseService {

    private final SurpriseItemStore items;
    private final SurpriseShelf shelf;
    private final EventWindow window;
    private final Clock clock;
    private final TakingPass passes = new TakingPass();

    public SurpriseServiceImpl(SurpriseItemStore items, SurpriseShelf shelf, EventWindow window, Clock clock) {
        this.items = items;
        this.shelf = shelf;
        this.window = window;
        this.clock = clock;
    }

    @Override
    public EventStatus status() {
        Instant now = clock.instant();
        return new EventStatus(window.phase(now), now, window.opensAt(), window.closesAt());
    }

    @Override
    public List<CollectionItem> collection() {
        requireOpen();
        return shelf.named(items.listPublished());
    }

    @Override
    public StorageService.StoredObject cover(Long id) {
        return shelf.cover(published(id));
    }

    @Override
    public String pass() {
        requireOpen();
        return passes.issue(clock.instant());
    }

    @Override
    public ItemFile file(Long id, String pass) {
        requirePass(pass);
        return shelf.file(published(id));
    }

    @Override
    public CollectionArchive archive(String pass) {
        requirePass(pass);
        return shelf.archive(collection());
    }

    @Override
    public void countDownload(List<Long> ids) {
        items.countDownload(ids);
    }

    /** An item still being prepared answers like one that does not exist. */
    private SurpriseItem published(Long id) {
        requireOpen();
        return items.find(id).filter(SurpriseItem::published).orElseThrow(() -> new NotFoundException("Ressource", "id", id));
    }

    private void requirePass(String pass) {
        requireOpen();
        if (!passes.accepts(pass, clock.instant())) throw new UnauthenticatedException("Connecte-toi pour prendre les cadeaux.");
    }

    private void requireOpen() {
        Phase phase = window.phase(clock.instant());
        if (phase == Phase.BEFORE) throw new ForbiddenException("Ce n'est pas encore l'heure.");
        if (phase == Phase.AFTER) throw new ForbiddenException("La porte s'est refermée.");
    }
}
