package com.brandonkamga.lescracks.exam.application;

import com.brandonkamga.lescracks.exam.domain.model.ExamContent;
import com.brandonkamga.lescracks.exam.domain.model.ExamVariant;
import com.brandonkamga.lescracks.exam.domain.model.ExamVersion;
import com.brandonkamga.lescracks.exam.domain.port.ExamStore;
import com.brandonkamga.lescracks.exam.domain.port.ExamVariantStore;
import com.brandonkamga.lescracks.shared.exception.BadRequestException;
import com.brandonkamga.lescracks.shared.exception.ConflictException;
import com.brandonkamga.lescracks.shared.exception.NotFoundException;
import com.brandonkamga.lescracks.storage.domain.PrivateStorage;
import com.brandonkamga.lescracks.storage.domain.Upload;

import java.time.Clock;
import java.util.Map;

public class ExamVariantServiceImpl implements ExamVariantService {

    private final ExamStore exams;
    private final ExamVariantStore variants;
    private final PrivateStorage storage;
    private final Clock clock;

    public ExamVariantServiceImpl(ExamStore exams, ExamVariantStore variants, PrivateStorage storage, Clock clock) {
        this.exams = exams;
        this.variants = variants;
        this.storage = storage;
        this.clock = clock;
    }

    @Override
    public VariantsOverview overview(Long examId) {
        requireExam(examId);
        ExamContent content = exams.findDraft(examId).or(() -> exams.findLatestPublished(examId))
                .map(ExamVersion::getContent).orElse(ExamContent.empty());
        return new VariantsOverview(variants.list(examId), content.answerKeys(), content.needsFile());
    }

    @Override
    public ExamVariant add(Long examId, String label, Upload file, Map<String, String> answers) {
        requireExam(examId);
        boolean sent = file != null && !file.isEmpty();
        if (sent && file.content().length > ExamVariant.MAX_FILE_BYTES) throw new BadRequestException("Le fichier dépasse 25 Mo.");
        // Checked before the file is kept, so a refusal leaves nothing behind.
        String name = sent ? fileName(file.originalName()) : null;
        ExamVariant checked = ExamVariant.create(examId, label, name, sent ? file.content().length : 0, answers, clock.instant());
        if (variants.labelTaken(examId, checked.label())) {
            throw new ConflictException("Une variante s’appelle déjà « " + checked.label() + " ».");
        }
        String key = sent ? storage.store(name, file.content(), "application/octet-stream") : null;
        try {
            return variants.save(checked.kept(key));
        } catch (RuntimeException failure) {
            if (key != null) storage.delete(key);
            throw failure;
        }
    }

    @Override
    public void remove(Long examId, Long id) {
        ExamVariant variant = variant(examId, id);
        variants.delete(variant.id());
        if (variant.hasFile()) storage.delete(variant.fileKey());
    }

    @Override
    public VariantFile file(Long examId, Long id) {
        ExamVariant variant = variant(examId, id);
        if (!variant.hasFile()) throw new NotFoundException("Fichier", "variante", variant.label());
        return new VariantFile(variant.fileName(), storage.read(variant.fileKey())
                .orElseThrow(() -> new NotFoundException("Fichier", "variante", variant.label())));
    }

    private void requireExam(Long examId) {
        if (exams.findById(examId).isEmpty()) throw new NotFoundException("Examen", "id", examId);
    }

    private ExamVariant variant(Long examId, Long id) {
        return variants.find(examId, id).orElseThrow(() -> new NotFoundException("Variante", "id", id));
    }

    /** Only a name: whatever path the sender's system put in front of it is dropped. */
    private static String fileName(String original) {
        String name = original == null ? "" : original.replace('\\', '/');
        name = name.substring(name.lastIndexOf('/') + 1).strip();
        if (name.isEmpty()) return "dossier";
        return name.length() > 200 ? name.substring(name.length() - 200) : name;
    }
}
