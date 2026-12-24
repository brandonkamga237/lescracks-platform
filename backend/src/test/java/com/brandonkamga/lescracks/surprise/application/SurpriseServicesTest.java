package com.brandonkamga.lescracks.surprise.application;

import com.brandonkamga.lescracks.shared.exception.BadRequestException;
import com.brandonkamga.lescracks.shared.exception.ForbiddenException;
import com.brandonkamga.lescracks.shared.exception.NotFoundException;
import com.brandonkamga.lescracks.shared.exception.UnauthenticatedException;
import com.brandonkamga.lescracks.storage.domain.LargeUpload;
import com.brandonkamga.lescracks.storage.domain.Upload;
import com.brandonkamga.lescracks.support.InMemoryTaxonomy;
import com.brandonkamga.lescracks.surprise.domain.model.EventWindow;
import com.brandonkamga.lescracks.surprise.domain.model.ItemDetails;
import com.brandonkamga.lescracks.surprise.domain.model.ItemKind;
import com.brandonkamga.lescracks.surprise.domain.model.Phase;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import java.io.ByteArrayInputStream;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.time.Clock;
import java.time.Instant;
import java.time.ZoneOffset;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.zip.ZipEntry;
import java.util.zip.ZipInputStream;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

class SurpriseServicesTest {

    private static final Instant OPENS = Instant.parse("2026-12-24T23:00:00Z");
    private static final Instant CLOSES = Instant.parse("2026-12-25T23:00:00Z");
    private static final Instant DURING = Instant.parse("2026-12-25T10:00:00Z");

    private final InMemorySurpriseItemStore items = new InMemorySurpriseItemStore();
    private final InMemoryPrivateStorage storage = new InMemoryPrivateStorage();
    private final InMemoryTaxonomy taxonomy = new InMemoryTaxonomy();
    private final SurpriseShelf shelf = new SurpriseShelf(taxonomy.service, storage);
    private final SurprisePreparationService preparation = new SurprisePreparationServiceImpl(items, shelf, taxonomy.service, storage, Clock.fixed(OPENS.minusSeconds(3600), ZoneOffset.UTC));
    private Long network;

    @BeforeEach
    void domain() {
        network = taxonomy.theme("Réseau").getId();
    }

    private SurpriseService at(Instant now) {
        return new SurpriseServiceImpl(items, shelf, new EventWindow(OPENS, CLOSES), Clock.fixed(now, ZoneOffset.UTC));
    }

    private CollectionArchive archiveDuring() {
        SurpriseService during = at(DURING);
        return during.archive(during.pass());
    }

    private static LargeUpload pdf(String name, String text) {
        byte[] bytes = ("%PDF-" + text).getBytes(StandardCharsets.UTF_8);
        return new LargeUpload(name, bytes.length, () -> new ByteArrayInputStream(bytes));
    }

    private Long published(String title, String text) {
        Long id = preparation.add(pdf(title + ".pdf", text)).item().id();
        preparation.edit(id, new ItemDetails(title, "", "", ItemKind.BOOK, network, 12, "fr"));
        return preparation.publish(id, true).item().id();
    }

    @Test
    @DisplayName("nothing is taken without the pass of a member, and a made-up one is refused")
    void needsPass() {
        Long id = published("TCP", "a");
        SurpriseService open = at(DURING);
        String foreign = at(DURING).pass();

        for (String pass : new String[]{null, "", ".", "nothing", "99999999999.AAAA", foreign}) {
            assertThatThrownBy(() -> open.file(id, pass)).as("pass %s", pass).isInstanceOf(UnauthenticatedException.class);
            assertThatThrownBy(() -> open.archive(pass)).as("pass %s", pass).isInstanceOf(UnauthenticatedException.class);
        }
    }

    @Test
    @DisplayName("a pass runs out after a few minutes")
    void passExpires() {
        TakingPass passes = new TakingPass();
        String pass = passes.issue(DURING);

        assertThat(passes.accepts(pass, DURING.plus(TakingPass.LIFE).minusSeconds(1))).isTrue();
        assertThat(passes.accepts(pass, DURING.plus(TakingPass.LIFE))).isFalse();
    }

    @Test
    @DisplayName("before the hour, everything but the status is refused, even with the right id")
    void closedBefore() {
        Long id = published("TCP", "a");
        SurpriseService before = at(OPENS.minusMillis(1));

        assertThat(before.status().phase()).isEqualTo(Phase.BEFORE);
        assertThatThrownBy(before::collection).isInstanceOf(ForbiddenException.class);
        assertThatThrownBy(before::pass).isInstanceOf(ForbiddenException.class);
        assertThatThrownBy(() -> before.archive(null)).isInstanceOf(ForbiddenException.class);
        assertThatThrownBy(() -> before.file(id, null)).isInstanceOf(ForbiddenException.class);
        assertThatThrownBy(() -> before.cover(id)).isInstanceOf(ForbiddenException.class);
        assertThatThrownBy(() -> before.file(999L, null)).as("an unknown id gives nothing away").isInstanceOf(ForbiddenException.class);
    }

    @Test
    @DisplayName("once the day is over, nothing can be downloaded any more")
    void closedAfter() {
        Long id = published("TCP", "a");
        SurpriseService after = at(CLOSES);

        assertThat(after.status().phase()).isEqualTo(Phase.AFTER);
        assertThatThrownBy(after::collection).isInstanceOf(ForbiddenException.class);
        assertThatThrownBy(() -> after.file(id, null)).isInstanceOf(ForbiddenException.class);
        assertThatThrownBy(() -> after.archive(null)).isInstanceOf(ForbiddenException.class);
    }

    @Test
    @DisplayName("during the day, visitors get what is published and only that")
    void open() throws IOException {
        Long shown = published("TCP", "a");
        Long hidden = preparation.add(pdf("brouillon.pdf", "b")).item().id();
        SurpriseService open = at(DURING);

        assertThat(open.collection()).extracting(given -> given.item().id()).containsExactly(shown);
        assertThat(open.collection().get(0).domain()).isEqualTo("Réseau");
        assertThat(open.file(shown, open.pass()).name()).isEqualTo("TCP.pdf");
        assertThat(open.file(shown, open.pass()).content().content().readAllBytes()).isEqualTo("%PDF-a".getBytes(StandardCharsets.UTF_8));
        assertThatThrownBy(() -> open.file(hidden, open.pass())).isInstanceOf(NotFoundException.class);
    }

    @Test
    @DisplayName("the archive holds every file under its domain, and its size is known to the byte")
    void archive() throws IOException {
        published("Réseaux : les bases", "un");
        published("Réseaux ? les bases", "deux");
        CollectionArchive archive = archiveDuring();
        ByteArrayOutputStream out = new ByteArrayOutputStream();

        archive.writeTo(out);

        assertThat(archive.size()).isEqualTo(out.size());
        assertThat(read(out)).containsExactly(
                Map.entry("Réseau/Réseaux les bases.pdf", "%PDF-un"),
                Map.entry("Réseau/Réseaux les bases (2).pdf", "%PDF-deux"));
    }

    @Test
    @DisplayName("a file lost by the storage is reported to the team and left out of the archive")
    void lostFile() {
        Long kept = published("TCP", "a");
        Long lost = published("UDP", "b");
        storage.delete(items.find(lost).orElseThrow().file().key());

        assertThat(preparation.listBroken()).containsExactly(lost);
        assertThat(archiveDuring().itemIds()).containsExactly(kept);
    }

    @Test
    @DisplayName("a new item is named after its file, hidden, and needs a domain to be published")
    void preparing() {
        CollectionItem added = preparation.add(pdf("Le_modèle OSI.pdf", "a"));

        assertThat(added.item().details().title()).isEqualTo("Le modèle OSI");
        assertThat(added.item().published()).isFalse();
        assertThatThrownBy(() -> preparation.publish(added.item().id(), true)).isInstanceOf(BadRequestException.class);
    }

    @Test
    @DisplayName("a refused file leaves nothing in the storage")
    void refusedFile() {
        byte[] program = {'M', 'Z', 0, 0, 0, 0};
        assertThatThrownBy(() -> preparation.add(new LargeUpload("livre.pdf", program.length, () -> new ByteArrayInputStream(program))))
                .isInstanceOf(BadRequestException.class);
        assertThatThrownBy(() -> preparation.add(new LargeUpload("livre.pdf", SurprisePreparationServiceImpl.MAX_FILE + 1, () -> new ByteArrayInputStream(program))))
                .isInstanceOf(BadRequestException.class);

        assertThat(storage.objects).isEmpty();
    }

    @Test
    @DisplayName("replacing or removing an item takes its old file and cover out of the storage")
    void cleaning() {
        Long id = published("TCP", "a");
        preparation.changeCover(id, new Upload("c.png", "image/png", new byte[]{1}));
        preparation.replaceFile(id, pdf("v2.pdf", "nouveau"));
        assertThat(storage.objects).hasSize(2);

        preparation.remove(id);

        assertThat(storage.objects).isEmpty();
        assertThat(items.list()).isEmpty();
    }

    @Test
    @DisplayName("a cover is a picture a browser shows without running anything")
    void coverType() {
        Long id = published("TCP", "a");
        assertThatThrownBy(() -> preparation.changeCover(id, new Upload("c.svg", "image/svg+xml", new byte[]{1}))).isInstanceOf(BadRequestException.class);
    }

    private static Map<String, String> read(ByteArrayOutputStream archive) throws IOException {
        Map<String, String> files = new LinkedHashMap<>();
        try (ZipInputStream zip = new ZipInputStream(new ByteArrayInputStream(archive.toByteArray()), StandardCharsets.UTF_8)) {
            for (ZipEntry entry = zip.getNextEntry(); entry != null; entry = zip.getNextEntry()) {
                files.put(entry.getName(), new String(zip.readAllBytes(), StandardCharsets.UTF_8));
            }
        }
        return files;
    }
}
