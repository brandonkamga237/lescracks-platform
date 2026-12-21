package com.brandonkamga.lescracks.exam.infra.persistence;

import com.brandonkamga.lescracks.exam.domain.model.Exam;
import com.brandonkamga.lescracks.exam.domain.model.ExamVariant;
import com.brandonkamga.lescracks.exam.domain.port.ExamStore;
import com.brandonkamga.lescracks.exam.domain.port.ExamVariantStore;
import com.brandonkamga.lescracks.support.PostgresIT;

import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.dao.DuplicateKeyException;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.Map;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

@Transactional
class JdbcExamVariantStoreIT extends PostgresIT {

    private static final Instant NOW = Instant.parse("2026-12-18T10:00:00Z");

    @Autowired private ExamStore exams;
    @Autowired private ExamVariantStore variants;

    private Long exam(String slug) {
        return exams.save(Exam.builder().slug(slug).title(slug).createdAt(NOW).updatedAt(NOW).build()).getId();
    }

    private ExamVariant variant(Long examId, String label) {
        return variants.save(ExamVariant.create(examId, label, "boutique-" + label + ".tar.gz", 96_000,
                Map.of("commit_bug", "a1b2c3d4e5", "arbre_final", "c8caf0384d"), NOW).kept("key-" + label));
    }

    @Test
    @DisplayName("a variant comes back with its file, its answers and its id")
    void roundTrip() {
        Long examId = exam("git");

        ExamVariant saved = variant(examId, "101");

        ExamVariant read = variants.find(examId, saved.id()).orElseThrow();
        assertThat(read).isEqualTo(saved);
        assertThat(read.id()).isNotNull();
        assertThat(read.fileKey()).isEqualTo("key-101");
        assertThat(read.answers()).containsEntry("arbre_final", "c8caf0384d");
    }

    @Test
    @DisplayName("a variant without a file is stored with no file columns")
    void withoutFile() {
        Long examId = exam("git");

        ExamVariant saved = variants.save(ExamVariant.create(examId, "1", null, 0, Map.of(), NOW));

        assertThat(variants.find(examId, saved.id()).orElseThrow().hasFile()).isFalse();
    }

    @Test
    @DisplayName("variants are listed by label, for their own exam only")
    void list() {
        Long git = exam("git");
        Long linux = exam("linux");
        variant(git, "102");
        variant(git, "101");
        variant(linux, "900");

        assertThat(variants.list(git)).extracting(ExamVariant::label).containsExactly("101", "102");
        assertThat(variants.find(linux, variants.list(git).get(0).id())).isEmpty();
    }

    @Test
    @DisplayName("a label is taken within its exam only, and the database refuses a duplicate")
    void labels() {
        Long git = exam("git");
        Long linux = exam("linux");
        variant(git, "101");

        assertThat(variants.labelTaken(git, "101")).isTrue();
        assertThat(variants.labelTaken(linux, "101")).isFalse();
        assertThatThrownBy(() -> variant(git, "101")).isInstanceOf(DuplicateKeyException.class);
    }

    @Test
    @DisplayName("deleting removes the variant")
    void delete() {
        Long git = exam("git");
        ExamVariant saved = variant(git, "101");

        variants.delete(saved.id());

        assertThat(variants.find(git, saved.id())).isEmpty();
    }
}
