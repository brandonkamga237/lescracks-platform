package com.brandonkamga.lescracks.exam.application;

import com.brandonkamga.lescracks.exam.domain.model.Block;
import com.brandonkamga.lescracks.exam.domain.model.BlockType;
import com.brandonkamga.lescracks.exam.domain.model.ExamContent;
import com.brandonkamga.lescracks.exam.domain.model.ExamRules;
import com.brandonkamga.lescracks.exam.domain.model.ExamVariant;
import com.brandonkamga.lescracks.exam.domain.model.Presentation;
import com.brandonkamga.lescracks.exam.domain.model.Step;
import com.brandonkamga.lescracks.shared.exception.BadRequestException;
import com.brandonkamga.lescracks.shared.exception.ConflictException;
import com.brandonkamga.lescracks.shared.exception.NotFoundException;
import com.brandonkamga.lescracks.storage.domain.PrivateStorage;
import com.brandonkamga.lescracks.storage.domain.StorageService;
import com.brandonkamga.lescracks.storage.domain.Upload;

import com.brandonkamga.lescracks.taxonomy.application.TaxonomyService;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import java.io.ByteArrayInputStream;
import java.io.InputStream;
import java.time.Clock;
import java.time.Instant;
import java.time.ZoneOffset;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.UUID;

import static org.mockito.Mockito.mock;
import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

class ExamVariantServiceTest {

    private static final Clock CLOCK = Clock.fixed(Instant.parse("2026-12-18T10:00:00Z"), ZoneOffset.UTC);

    private final InMemoryExamStore exams = new InMemoryExamStore();
    private final InMemoryExamVariantStore store = new InMemoryExamVariantStore();
    private final Map<String, byte[]> files = new HashMap<>();
    private final PrivateStorage storage = new PrivateStorage() {
        @Override
        public String store(String originalName, byte[] content, String contentType) {
            String key = UUID.randomUUID().toString();
            files.put(key, content);
            return key;
        }

        @Override
        public String store(String originalName, InputStream content, long size, String contentType) {
            throw new UnsupportedOperationException("the exams send their files whole");
        }

        @Override
        public boolean exists(String key) {
            return files.containsKey(key);
        }

        @Override
        public Optional<StorageService.StoredObject> read(String key) {
            return Optional.ofNullable(files.get(key))
                    .map(bytes -> new StorageService.StoredObject(new ByteArrayInputStream(bytes), "application/octet-stream", bytes.length));
        }

        @Override
        public void delete(String key) {
            files.remove(key);
        }
    };
    private final ExamVariantService variants = new ExamVariantServiceImpl(exams, store, storage, CLOCK);
    private Long examId;

    @BeforeEach
    void anExamWithTwoShortAnswersAndAFile() {
        ExamAuthoringService authoring = new ExamAuthoringServiceImpl(exams, mock(TaxonomyService.class), CLOCK);
        examId = authoring.create("Git").exam().getId();
        List<Block> blocks = List.of(
                new Block("f", BlockType.FILE, "Télécharge ton dépôt.", 0, List.of(), List.of(), "", "", List.of(), false),
                new Block("a", BlockType.SHORT, "Quel commit ?", 10, List.of(), List.of(), "commit_bug", "", List.of(), false),
                new Block("b", BlockType.SHORT, "Quel arbre ?", 10, List.of(), List.of(), "arbre_final", "", List.of(), false));
        authoring.save(examId, new ExamDraft("Git", new Presentation("Résumé", List.of("Trier"), "", "", "", "", ""),
                ExamRules.defaults(), new ExamContent(List.of(new Step("Réparer", 0, blocks)))));
    }

    private static Upload archive() {
        return new Upload("C:\\Users\\sam\\boutique-101.tar.gz", "application/gzip", new byte[]{1, 2, 3});
    }

    @Test
    @DisplayName("a variant keeps its file under the name alone, and its answers as given")
    void add() {
        ExamVariant added = variants.add(examId, "101", archive(), Map.of("commit_bug", "a1b2c3d4e5", "arbre_final", "c8caf0384d"));

        assertThat(added.fileName()).isEqualTo("boutique-101.tar.gz");
        assertThat(added.fileSize()).isEqualTo(3);
        assertThat(files).containsKey(added.fileKey());
        assertThat(store.find(examId, added.id()).orElseThrow().answers()).containsEntry("commit_bug", "a1b2c3d4e5");
    }

    @Test
    @DisplayName("a refused variant leaves nothing in the storage")
    void refusalLeavesNothing() {
        assertThatThrownBy(() -> variants.add(examId, "101", archive(), Map.of("Mauvaise clé", "x"))).isInstanceOf(BadRequestException.class);
        variants.add(examId, "102", archive(), Map.of());
        assertThatThrownBy(() -> variants.add(examId, "102", archive(), Map.of())).isInstanceOf(ConflictException.class);

        assertThat(files).hasSize(1);
        assertThat(store.list(examId)).hasSize(1);
    }

    @Test
    @DisplayName("a file over 25 MB is refused")
    void tooBig() {
        Upload big = new Upload("big.tar.gz", "application/gzip", new byte[25 * 1024 * 1024 + 1]);

        assertThatThrownBy(() -> variants.add(examId, "101", big, Map.of())).hasMessage("Le fichier dépasse 25 Mo.");
        assertThat(files).isEmpty();
    }

    @Test
    @DisplayName("a file kept for a variant that could not be saved is removed again")
    void saveFailure() {
        store.failure = new IllegalStateException("database down");

        assertThatThrownBy(() -> variants.add(examId, "101", archive(), Map.of())).isInstanceOf(IllegalStateException.class);

        assertThat(files).isEmpty();
    }

    @Test
    @DisplayName("removing a variant removes its file")
    void remove() {
        ExamVariant added = variants.add(examId, "101", archive(), Map.of());

        variants.remove(examId, added.id());

        assertThat(store.list(examId)).isEmpty();
        assertThat(files).isEmpty();
        assertThatThrownBy(() -> variants.remove(examId, added.id())).isInstanceOf(NotFoundException.class);
    }

    @Test
    @DisplayName("the overview says what the exam asks and which answer each variant lacks")
    void overview() {
        variants.add(examId, "101", archive(), Map.of("commit_bug", "a1b2c3d4e5", "arbre_final", "c8caf0384d"));
        variants.add(examId, "102", archive(), Map.of("commit_bug", "ffffffffff"));

        VariantsOverview overview = variants.overview(examId);

        assertThat(overview.expectedKeys()).containsExactly("arbre_final", "commit_bug");
        assertThat(overview.needsFile()).isTrue();
        assertThat(overview.variants().get(1).missing(overview.expectedKeys())).containsExactly("arbre_final");
        assertThat(overview.variants().get(0).missing(overview.expectedKeys())).isEmpty();
    }

    @Test
    @DisplayName("the file of a variant comes back with its name, and a variant of another exam is not found")
    void file() {
        ExamVariant added = variants.add(examId, "101", archive(), Map.of());

        assertThat(variants.file(examId, added.id()).name()).isEqualTo("boutique-101.tar.gz");
        assertThat(variants.file(examId, added.id()).content().size()).isEqualTo(3);
        assertThatThrownBy(() -> variants.file(examId + 1, added.id())).isInstanceOf(NotFoundException.class);
        assertThatThrownBy(() -> variants.overview(999L)).isInstanceOf(NotFoundException.class);
    }

    @Test
    @DisplayName("an exam that hands out no file takes variants without one")
    void withoutFile() {
        ExamVariant added = variants.add(examId, "101", null, Map.of("commit_bug", "x"));

        assertThat(added.hasFile()).isFalse();
        assertThatThrownBy(() -> variants.file(examId, added.id())).isInstanceOf(NotFoundException.class);
    }
}
