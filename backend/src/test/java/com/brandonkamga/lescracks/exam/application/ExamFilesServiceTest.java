package com.brandonkamga.lescracks.exam.application;

import com.brandonkamga.lescracks.account.application.AccountDirectory;
import com.brandonkamga.lescracks.account.application.AccountSummary;
import com.brandonkamga.lescracks.exam.domain.model.Block;
import com.brandonkamga.lescracks.exam.domain.model.BlockType;
import com.brandonkamga.lescracks.exam.domain.model.ExamContent;
import com.brandonkamga.lescracks.exam.domain.model.ExamRegistration;
import com.brandonkamga.lescracks.exam.domain.model.ExamRules;
import com.brandonkamga.lescracks.exam.domain.model.ExamVariant;
import com.brandonkamga.lescracks.exam.domain.model.Presentation;
import com.brandonkamga.lescracks.exam.domain.model.Step;
import com.brandonkamga.lescracks.exam.domain.port.ExamEvents;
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
import java.time.Duration;
import java.time.Instant;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

class ExamFilesServiceTest {

    private static final Instant NOW = Instant.parse("2026-12-21T10:00:00Z");
    private static final String EMAIL = "awa@example.com";

    private final MovingClock clock = new MovingClock(NOW);
    private final InMemoryExamStore exams = new InMemoryExamStore();
    private final InMemoryExamVariantStore variants = new InMemoryExamVariantStore();
    private final InMemoryExamRegistrationStore registrations = new InMemoryExamRegistrationStore();
    private final InMemoryExamAttemptStore attempts = new InMemoryExamAttemptStore();
    private final InMemoryExamGradeStore grades = new InMemoryExamGradeStore();
    private final InMemoryExamResultStore results = new InMemoryExamResultStore();
    private final AccountDirectory accounts = mock(AccountDirectory.class);
    private final Map<String, byte[]> files = new HashMap<>();
    private final PrivateStorage storage = new PrivateStorage() {
        @Override
        public String store(String originalName, byte[] content, String contentType) {
            String key = UUID.randomUUID() + originalName.substring(originalName.lastIndexOf('.'));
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
    private final ExamAuthoringService authoring = new ExamAuthoringServiceImpl(exams, mock(TaxonomyService.class), clock);
    private final ExamSittingService sitting = new ExamSittingServiceImpl(exams, variants, registrations, attempts, grades, results, accounts, mock(ExamEvents.class), clock);
    private final ExamFilesService service = new ExamFilesServiceImpl(exams, variants, registrations, attempts, accounts, storage, new ExamImageServiceImpl(storage), clock);

    private String imageKey;

    @BeforeEach
    void aSittingWithAFile() {
        imageKey = new ExamImageServiceImpl(storage).add(new Upload("schema.png", "image/png", new byte[] {(byte) 0x89, 'P', 'N', 'G', 13, 10, 26, 10, 0, 0, 0, 13}));
        Long exam = authoring.create("Linux").exam().getId();
        Block file = new Block("f1", BlockType.FILE, "Ton archive.", 0, List.of(), List.of(), "", "", List.of(), false);
        Block deposit = new Block("d1", BlockType.DEPOSIT, "Dépose.", 5, List.of(), List.of(), "", "", List.of(), false);
        Block written = new Block("w1", BlockType.WRITTEN, "Explique ![schéma](exam-image:" + imageKey + ").", 10, List.of(), List.of(), "", "", List.of(), true);
        authoring.save(exam, new ExamDraft("Linux", new Presentation("Résumé", List.of("Trier"), "", "", "", "", ""),
                new ExamRules(60, 70, 85, 7), new ExamContent(List.of(new Step("Explorer", 0, List.of(file, deposit, written))))));
        authoring.publish(exam);
        String key = storage.store("boutique-101.tar.gz", "archive".getBytes(), "application/octet-stream");
        Long variant = variants.save(ExamVariant.create(exam, "101", "boutique-101.tar.gz", 7, Map.of(), NOW).kept(key)).id();
        when(accounts.find(EMAIL)).thenReturn(Optional.of(AccountSummary.builder().id(7L).email(EMAIL).firstName("Awa").lastName("Ngono").emailVerified(true).build()));
        ExamRegistration open = ExamRegistration.sign(exam, 7L, NOW);
        open.open(variant, NOW);
        registrations.save(open);
        sitting.start("linux", EMAIL);
    }

    @Test
    @DisplayName("the candidate downloads the file kept for them under its own name")
    void workFile() {
        ExamFilesService.WorkFile file = service.workFile("linux", EMAIL);

        assertThat(file.name()).isEqualTo("boutique-101.tar.gz");
        assertThat(sitting.findSitting("linux", EMAIL).orElseThrow().variantFileName()).isEqualTo("boutique-101.tar.gz");
    }

    @Test
    @DisplayName("a deposit is kept as the answer, a new one replaces it and frees the old file")
    void deposit() {
        int before = files.size();
        service.deposit("linux", EMAIL, "d1", new Upload("C:\\Users\\awa\\rendu.zip", "application/zip", "un".getBytes()));
        String first = sitting.findSitting("linux", EMAIL).orElseThrow().answers().get("d1");
        assertThat(first).contains("\"name\":\"rendu.zip\"").contains("\"size\":2");
        assertThat(files).hasSize(before + 1);

        service.deposit("linux", EMAIL, "d1", new Upload("rendu2.zip", "application/zip", "deux".getBytes()));

        assertThat(sitting.findSitting("linux", EMAIL).orElseThrow().answers().get("d1")).contains("rendu2.zip");
        assertThat(files).hasSize(before + 1);
    }

    @Test
    @DisplayName("only a deposit question takes a file, and an empty file is refused")
    void refused() {
        assertThatThrownBy(() -> service.deposit("linux", EMAIL, "w1", new Upload("a.zip", "x", "a".getBytes()))).isInstanceOf(NotFoundException.class);
        assertThatThrownBy(() -> service.deposit("linux", EMAIL, "d1", new Upload("a.zip", "x", new byte[0]))).isInstanceOf(BadRequestException.class);
        assertThatThrownBy(() -> service.deposit("linux", EMAIL, "d1", null)).isInstanceOf(BadRequestException.class);
    }

    @Test
    @DisplayName("a deposit still goes through during the grace, and not after")
    void grace() {
        clock.advance(Duration.ofMinutes(63));
        service.deposit("linux", EMAIL, "d1", new Upload("tard.zip", "x", "a".getBytes()));

        clock.advance(Duration.ofMinutes(3));
        assertThatThrownBy(() -> service.deposit("linux", EMAIL, "d1", new Upload("trop-tard.zip", "x", "a".getBytes()))).isInstanceOf(ConflictException.class);
    }

    @Test
    @DisplayName("a picture is served only if the exam the candidate sits shows it")
    void image() {
        assertThat(service.image("linux", EMAIL, imageKey)).isNotNull();

        String stranger = storage.store("autre.png", "x".getBytes(), "image/png");
        assertThatThrownBy(() -> service.image("linux", EMAIL, stranger)).isInstanceOf(NotFoundException.class);
    }

    @Test
    @DisplayName("the team downloads what was handed in, under its name, from the right exam only")
    void teamDownload() {
        service.deposit("linux", EMAIL, "d1", new Upload("rendu \"final\".zip", "application/zip", "contenu".getBytes()));
        Long attempt = attempts.findByRegistration(registrations.find(exams.findPublishedBySlug("linux").orElseThrow().exam().getId(), 7L).orElseThrow().getId()).orElseThrow().getId();
        Long exam = attempts.find(attempt).orElseThrow().getExamId();

        ExamFilesService.WorkFile file = service.deposit(exam, attempt, "d1");

        assertThat(file.name()).isEqualTo("rendu \"final\".zip");
        assertThat(file.content().size()).isEqualTo(7);
        assertThatThrownBy(() -> service.deposit(exam + 1, attempt, "d1")).isInstanceOf(NotFoundException.class);
        assertThatThrownBy(() -> service.deposit(exam, attempt, "w1")).isInstanceOf(NotFoundException.class);
    }
}
