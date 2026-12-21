package com.brandonkamga.lescracks.exam.infra.persistence;

import com.brandonkamga.lescracks.exam.domain.model.ExamRegistration;
import com.brandonkamga.lescracks.exam.domain.model.RegistrationStatus;
import com.brandonkamga.lescracks.exam.domain.port.ExamRegistrationStore;

import org.springframework.jdbc.core.RowMapper;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Component;

import java.util.HashSet;
import java.util.List;
import java.util.Optional;
import java.util.Set;

import static com.brandonkamga.lescracks.shared.persistence.JdbcValues.at;
import static com.brandonkamga.lescracks.shared.persistence.JdbcValues.enumOf;
import static com.brandonkamga.lescracks.shared.persistence.JdbcValues.instant;
import static com.brandonkamga.lescracks.shared.persistence.JdbcValues.longOrNull;

@Component
class JdbcExamRegistrationStore implements ExamRegistrationStore {

    private static final String COLUMNS = "id, exam_id, account_id, status, variant_id, created_at, decided_at, opens_at";

    private static final RowMapper<ExamRegistration> ROW = (row, number) -> ExamRegistration.builder()
            .id(row.getLong("id"))
            .examId(row.getLong("exam_id"))
            .accountId(row.getLong("account_id"))
            .status(enumOf(row, "status", RegistrationStatus.class))
            .variantId(longOrNull(row, "variant_id"))
            .createdAt(instant(row, "created_at"))
            .decidedAt(instant(row, "decided_at"))
            .opensAt(instant(row, "opens_at"))
            .build();

    private final JdbcClient jdbc;

    JdbcExamRegistrationStore(JdbcClient jdbc) {
        this.jdbc = jdbc;
    }

    @Override
    public Optional<ExamRegistration> find(Long examId, Long accountId) {
        return jdbc.sql("SELECT " + COLUMNS + " FROM exam_registrations WHERE exam_id = :exam AND account_id = :account")
                .param("exam", examId).param("account", accountId).query(ROW).optional();
    }

    @Override
    public Optional<ExamRegistration> findInExam(Long examId, Long registrationId) {
        return jdbc.sql("SELECT " + COLUMNS + " FROM exam_registrations WHERE exam_id = :exam AND id = :id")
                .param("exam", examId).param("id", registrationId).query(ROW).optional();
    }

    @Override
    public List<ExamRegistration> listByExam(Long examId) {
        return jdbc.sql("SELECT " + COLUMNS + " FROM exam_registrations WHERE exam_id = :exam ORDER BY created_at, id")
                .param("exam", examId).query(ROW).list();
    }

    @Override
    public List<ExamRegistration> listByAccount(Long accountId) {
        return jdbc.sql("SELECT " + COLUMNS + " FROM exam_registrations WHERE account_id = :account ORDER BY created_at DESC, id DESC")
                .param("account", accountId).query(ROW).list();
    }

    @Override
    public Set<Long> reservedVariants(Long examId) {
        return new HashSet<>(jdbc.sql("SELECT variant_id FROM exam_registrations WHERE exam_id = :exam AND variant_id IS NOT NULL")
                .param("exam", examId).query(Long.class).list());
    }

    @Override
    public ExamRegistration save(ExamRegistration registration) {
        if (registration.getId() == null) {
            Long id = jdbc.sql("""
                            INSERT INTO exam_registrations (exam_id, account_id, status, variant_id, created_at, decided_at, opens_at)
                            VALUES (:exam, :account, :status, :variant, :createdAt, :decidedAt, :opensAt)
                            RETURNING id""")
                    .param("exam", registration.getExamId()).param("account", registration.getAccountId())
                    .param("status", registration.getStatus().name()).param("variant", registration.getVariantId())
                    .param("createdAt", at(registration.getCreatedAt())).param("decidedAt", at(registration.getDecidedAt()))
                    .param("opensAt", at(registration.getOpensAt()))
                    .query(Long.class).single();
            return registration.toBuilder().id(id).build();
        }
        jdbc.sql("""
                        UPDATE exam_registrations
                           SET status = :status, variant_id = :variant, created_at = :createdAt, decided_at = :decidedAt, opens_at = :opensAt
                         WHERE id = :id""")
                .param("status", registration.getStatus().name()).param("variant", registration.getVariantId())
                .param("createdAt", at(registration.getCreatedAt())).param("decidedAt", at(registration.getDecidedAt()))
                    .param("opensAt", at(registration.getOpensAt()))
                .param("id", registration.getId()).update();
        return registration.toBuilder().build();
    }
}
