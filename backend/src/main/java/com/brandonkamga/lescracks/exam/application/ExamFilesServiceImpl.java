package com.brandonkamga.lescracks.exam.application;

import com.brandonkamga.lescracks.account.application.AccountDirectory;
import com.brandonkamga.lescracks.exam.domain.model.BlockType;
import com.brandonkamga.lescracks.exam.domain.model.ExamAttempt;
import com.brandonkamga.lescracks.exam.domain.model.ExamVariant;
import com.brandonkamga.lescracks.exam.domain.model.ExamVersion;
import com.brandonkamga.lescracks.exam.domain.port.ExamAttemptStore;
import com.brandonkamga.lescracks.exam.domain.port.ExamRegistrationStore;
import com.brandonkamga.lescracks.exam.domain.port.ExamStore;
import com.brandonkamga.lescracks.exam.domain.port.ExamVariantStore;
import com.brandonkamga.lescracks.shared.exception.BadRequestException;
import com.brandonkamga.lescracks.shared.exception.NotFoundException;
import com.brandonkamga.lescracks.storage.domain.PrivateStorage;
import com.brandonkamga.lescracks.storage.domain.StorageService;
import com.brandonkamga.lescracks.storage.domain.Upload;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;

import java.time.Clock;
import java.util.Map;
import java.util.Optional;

/** Each store call stands alone: the file goes to object storage in the middle, so no transaction wraps it. */
public class ExamFilesServiceImpl implements ExamFilesService {

    static final int MAX_DEPOSIT_BYTES = 50 * 1024 * 1024;

    private static final ObjectMapper JSON = new ObjectMapper();

    private final ExamStore exams;
    private final ExamVariantStore variants;
    private final ExamAttemptStore attempts;
    private final SittingLookup lookup;
    private final PrivateStorage storage;
    private final ExamImageService images;
    private final Clock clock;

    public ExamFilesServiceImpl(ExamStore exams, ExamVariantStore variants, ExamRegistrationStore registrations, ExamAttemptStore attempts,
                                AccountDirectory accounts, PrivateStorage storage, ExamImageService images, Clock clock) {
        this.exams = exams;
        this.variants = variants;
        this.attempts = attempts;
        this.lookup = new SittingLookup(exams, registrations, attempts, accounts);
        this.storage = storage;
        this.images = images;
        this.clock = clock;
    }

    @Override
    public void deposit(String slug, String email, String blockId, Upload file) {
        ExamAttempt attempt = lookup.attempt(lookup.place(slug, email));
        attempt.requireDepositable(clock.instant());
        requireDepositBlock(attempt, blockId);
        if (file == null || file.isEmpty()) throw new BadRequestException("Choisis un fichier à déposer.");
        if (file.content().length > MAX_DEPOSIT_BYTES) throw new BadRequestException("Un dépôt pèse 50 Mo au plus.");

        String name = fileName(file.originalName());
        String key = storage.store(name, file.content(), "application/octet-stream");
        Optional<String> before = Optional.ofNullable(attempts.answers(attempt.getId()).get(blockId));
        attempts.saveAnswer(attempt.getId(), blockId, write(Map.of("key", key, "name", name, "size", file.content().length)), clock.instant());
        before.map(ExamFilesServiceImpl::keyOf).ifPresent(storage::delete);
    }

    @Override
    public WorkFile workFile(String slug, String email) {
        ExamAttempt attempt = lookup.attempt(lookup.place(slug, email));
        ExamVariant variant = Optional.ofNullable(attempt.getVariantId()).flatMap(id -> variants.find(attempt.getExamId(), id))
                .filter(ExamVariant::hasFile).orElseThrow(() -> new NotFoundException("Fichier", "examen", slug));
        return new WorkFile(variant.fileName(), storage.read(variant.fileKey()).orElseThrow(() -> new NotFoundException("Fichier", "examen", slug)));
    }

    @Override
    public WorkFile deposit(Long examId, Long attemptId, String blockId) {
        ExamAttempt attempt = attempts.find(attemptId).filter(found -> found.getExamId().equals(examId))
                .orElseThrow(() -> new NotFoundException("Tentative", "id", attemptId));
        String answer = Optional.ofNullable(attempts.answers(attempt.getId()).get(blockId)).orElseThrow(() -> new NotFoundException("Dépôt", "id", blockId));
        String key = keyOf(answer);
        if (key.isEmpty()) throw new NotFoundException("Dépôt", "id", blockId);
        return new WorkFile(nameOf(answer), storage.read(key).orElseThrow(() -> new NotFoundException("Dépôt", "id", blockId)));
    }

    @Override
    public StorageService.StoredObject image(String slug, String email, String key) {
        ExamAttempt attempt = lookup.attempt(lookup.place(slug, email));
        ExamVersion version = exams.findVersion(attempt.getVersionId()).orElseThrow(() -> new NotFoundException("Version", "id", attempt.getVersionId()));
        String reference = ExamImageService.REFERENCE + key;
        // A key is only served for what the pinned version shows: another subject's pictures stay out of reach.
        boolean shown = version.getContent().steps().stream().flatMap(step -> step.blocks().stream())
                .anyMatch(block -> block.prompt().contains(reference) || block.options().stream().anyMatch(option -> option.contains(reference)));
        if (!shown) throw new NotFoundException("Image", "clé", key);
        return images.require(key);
    }

    private void requireDepositBlock(ExamAttempt attempt, String blockId) {
        ExamVersion version = exams.findVersion(attempt.getVersionId()).orElseThrow(() -> new NotFoundException("Version", "id", attempt.getVersionId()));
        boolean found = version.getContent().steps().stream().flatMap(step -> step.blocks().stream())
                .anyMatch(block -> block.id().equals(blockId) && block.type() == BlockType.DEPOSIT);
        if (!found) throw new NotFoundException("Dépôt", "id", blockId);
    }

    private static String write(Map<String, Object> deposit) {
        try {
            return JSON.writeValueAsString(deposit);
        } catch (JsonProcessingException unwritable) {
            throw new IllegalStateException("A deposit answer cannot be written", unwritable);
        }
    }

    /** A deposit answer is {"key", "name", "size"}; only the key tells where the file is kept. */
    private static JsonNode read(String answerJson) {
        try {
            return JSON.readTree(answerJson);
        } catch (JsonProcessingException unreadable) {
            return JSON.nullNode();
        }
    }

    private static String keyOf(String answerJson) {
        return read(answerJson).path("key").asText("");
    }

    private static String nameOf(String answerJson) {
        return read(answerJson).path("name").asText("depot");
    }

    /** Only a name: whatever path the sender's system put in front of it is dropped. */
    private static String fileName(String original) {
        String name = original == null ? "" : original.replace('\\', '/');
        name = name.substring(name.lastIndexOf('/') + 1).strip();
        if (name.isEmpty()) return "depot";
        return name.length() > 200 ? name.substring(name.length() - 200) : name;
    }
}
