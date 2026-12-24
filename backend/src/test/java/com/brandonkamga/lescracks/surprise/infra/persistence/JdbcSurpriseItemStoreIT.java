package com.brandonkamga.lescracks.surprise.infra.persistence;

import com.brandonkamga.lescracks.support.PostgresIT;
import com.brandonkamga.lescracks.surprise.domain.model.FileFormat;
import com.brandonkamga.lescracks.surprise.domain.model.GivenFile;
import com.brandonkamga.lescracks.surprise.domain.model.ItemDetails;
import com.brandonkamga.lescracks.surprise.domain.model.ItemKind;
import com.brandonkamga.lescracks.surprise.domain.model.SurpriseItem;
import com.brandonkamga.lescracks.surprise.domain.port.SurpriseItemStore;
import com.brandonkamga.lescracks.taxonomy.application.TaxonomyService;

import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;

@Transactional
class JdbcSurpriseItemStoreIT extends PostgresIT {

    private static final Instant NOW = Instant.parse("2026-12-24T10:00:00Z");

    @Autowired private SurpriseItemStore items;
    @Autowired private TaxonomyService taxonomy;

    private SurpriseItem added(String name) {
        return items.add(SurpriseItem.from(name + ".pdf", new GivenFile("key-" + name, FileFormat.PDF, 5_000_000_000L, 4_000_000_000L), NOW));
    }

    @Test
    @DisplayName("an item comes back as it was written, before and after it is filled in")
    void roundTrip() {
        SurpriseItem bare = added("a");
        assertThat(items.find(bare.id())).contains(bare);

        Long domain = taxonomy.createCategory("Systèmes embarqués").getId();
        SurpriseItem full = bare.edited(new ItemDetails("Titre", "Texte", "Autrice", ItemKind.GUIDE, domain, 320, "en"), NOW)
                .withCover("cover", NOW).shown(true, NOW);
        items.update(full);

        assertThat(items.find(bare.id())).contains(full);
    }

    @Test
    @DisplayName("new items go last, and only the published ones are listed for visitors")
    void order() {
        SurpriseItem first = added("a");
        SurpriseItem second = added("b");
        SurpriseItem third = added("c");
        assertThat(items.list()).extracting(SurpriseItem::id).containsExactly(first.id(), second.id(), third.id());

        items.reorder(List.of(third.id(), first.id()));
        assertThat(items.list()).extracting(SurpriseItem::id).containsExactly(third.id(), first.id(), second.id());

        Long domain = taxonomy.createCategory("Systèmes embarqués").getId();
        items.update(second.edited(new ItemDetails("b", "", "", ItemKind.BOOK, domain, null, null), NOW).shown(true, NOW));
        assertThat(items.listPublished()).extracting(SurpriseItem::id).containsExactly(second.id());
    }

    @Test
    @DisplayName("downloads add up, and a removed item is gone")
    void countAndDelete() {
        SurpriseItem one = added("a");
        SurpriseItem two = added("b");
        items.countDownload(List.of(one.id(), two.id()));
        items.countDownload(List.of(one.id()));

        assertThat(items.find(one.id()).orElseThrow().downloads()).isEqualTo(2);
        assertThat(items.find(two.id()).orElseThrow().downloads()).isEqualTo(1);

        items.delete(one.id());
        assertThat(items.find(one.id())).isEmpty();
    }
}
