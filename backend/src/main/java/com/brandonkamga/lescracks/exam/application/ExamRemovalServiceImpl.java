package com.brandonkamga.lescracks.exam.application;

import com.brandonkamga.lescracks.exam.domain.model.ExamAttempt;
import com.brandonkamga.lescracks.exam.domain.model.ExamVariant;
import com.brandonkamga.lescracks.exam.domain.port.ExamAttemptStore;
import com.brandonkamga.lescracks.exam.domain.port.ExamStore;
import com.brandonkamga.lescracks.exam.domain.port.ExamVariantStore;
import com.brandonkamga.lescracks.shared.exception.ConflictException;
import com.brandonkamga.lescracks.shared.exception.NotFoundException;
import com.brandonkamga.lescracks.storage.domain.PrivateStorage;

import java.util.List;
import java.util.stream.Stream;

public class ExamRemovalServiceImpl implements ExamRemovalService {

    private final ExamStore exams;
    private final ExamVariantStore variants;
    private final ExamAttemptStore attempts;
    private final PrivateStorage storage;

    public ExamRemovalServiceImpl(ExamStore exams, ExamVariantStore variants, ExamAttemptStore attempts, PrivateStorage storage) {
        this.exams = exams;
        this.variants = variants;
        this.attempts = attempts;
        this.storage = storage;
    }

    @Override
    public void remove(Long id) {
        if (exams.findById(id).isEmpty()) throw new NotFoundException("Examen", "id", id);
        if (attempts.listByExam(id).stream().anyMatch(ExamAttempt::inProgress)) {
            throw new ConflictException("Quelqu’un est en train de passer cet examen. Attends la fin de son épreuve, ou annule sa tentative depuis les copies.");
        }
        List<String> files = Stream.concat(
                variants.list(id).stream().filter(ExamVariant::hasFile).map(ExamVariant::fileKey),
                attempts.depositKeys(id).stream()).toList();
        exams.delete(id);
        // The rows go first: a file left behind is harmless, a copy whose file is gone is not.
        files.forEach(storage::delete);
    }
}
