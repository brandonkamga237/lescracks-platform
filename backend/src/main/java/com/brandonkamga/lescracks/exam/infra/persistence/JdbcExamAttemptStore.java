package com.brandonkamga.lescracks.exam.infra.persistence;

import com.brandonkamga.lescracks.exam.domain.model.AttemptStatus;
import com.brandonkamga.lescracks.exam.domain.model.ExamAttempt;
import com.brandonkamga.lescracks.exam.domain.model.SignalKind;
import com.brandonkamga.lescracks.exam.domain.port.ExamAttemptStore;

import org.springframework.jdbc.core.RowMapper;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Component;

import java.time.Instant;
import java.util.Collection;
import java.util.EnumMap;
import java.util.HashMap;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.Set;

import static com.brandonkamga.lescracks.shared.persistence.JdbcValues.at;
import static com.brandonkamga.lescracks.shared.persistence.JdbcValues.enumOf;
import static com.brandonkamga.lescracks.shared.persistence.JdbcValues.instant;
import static com.brandonkamga.lescracks.shared.persistence.JdbcValues.longOrNull;

@Component
class JdbcExamAttemptStore implements ExamAttemptStore {

    private static final String COLUMNS = "id, registration_id, exam_id, account_id, version_id, variant_id, number, status, "
            + "started_at, deadline_at, submitted_at, submitted_on_time, ai_used, ai_note";

    private static final RowMapper<ExamAttempt> ROW = (row, number) -> ExamAttempt.builder()
            .id(row.getLong("id"))
            .registrationId(row.getLong("registration_id"))
            .examId(row.getLong("exam_id"))
            .accountId(row.getLong("account_id"))
            .versionId(row.getLong("version_id"))
            .variantId(longOrNull(row, "variant_id"))
            .number(row.getInt("number"))
            .status(enumOf(row, "status", AttemptStatus.class))
            .startedAt(instant(row, "started_at"))
            .deadlineAt(instant(row, "deadline_at"))
            .submittedAt(instant(row, "submitted_at"))
            .submittedOnTime((Boolean) row.getObject("submitted_on_time"))
            .aiUsed((Boolean) row.getObject("ai_used"))
            .aiNote(row.getString("ai_note"))
            .build();

    private final JdbcClient jdbc;

    JdbcExamAttemptStore(JdbcClient jdbc) {
        this.jdbc = jdbc;
    }

    @Override
    public Optional<ExamAttempt> find(Long id) {
        return jdbc.sql("SELECT " + COLUMNS + " FROM exam_attempts WHERE id = :id").param("id", id).query(ROW).optional();
    }

    @Override
    public Optional<ExamAttempt> findByRegistration(Long registrationId) {
        return jdbc.sql("SELECT " + COLUMNS + " FROM exam_attempts WHERE registration_id = :registration AND status <> 'CANCELLED' ORDER BY number DESC LIMIT 1")
                .param("registration", registrationId).query(ROW).optional();
    }

    @Override
    public ExamAttempt save(ExamAttempt attempt) {
        if (attempt.getId() == null) {
            Long id = jdbc.sql("""
                            INSERT INTO exam_attempts (registration_id, exam_id, account_id, version_id, variant_id, number, status,
                                                       started_at, deadline_at, submitted_at, submitted_on_time, ai_used, ai_note)
                            VALUES (:registration, :exam, :account, :version, :variant, :number, :status,
                                    :startedAt, :deadlineAt, :submittedAt, :onTime, :aiUsed, :aiNote)
                            RETURNING id""")
                    .param("registration", attempt.getRegistrationId()).param("exam", attempt.getExamId())
                    .param("account", attempt.getAccountId()).param("version", attempt.getVersionId())
                    .param("variant", attempt.getVariantId()).param("number", attempt.getNumber())
                    .param("status", attempt.getStatus().name()).param("startedAt", at(attempt.getStartedAt()))
                    .param("deadlineAt", at(attempt.getDeadlineAt())).param("submittedAt", at(attempt.getSubmittedAt()))
                    .param("onTime", attempt.getSubmittedOnTime()).param("aiUsed", attempt.getAiUsed()).param("aiNote", attempt.getAiNote())
                    .query(Long.class).single();
            return attempt.toBuilder().id(id).build();
        }
        jdbc.sql("""
                        UPDATE exam_attempts
                           SET status = :status, submitted_at = :submittedAt, submitted_on_time = :onTime,
                               ai_used = :aiUsed, ai_note = :aiNote
                         WHERE id = :id""")
                .param("status", attempt.getStatus().name()).param("submittedAt", at(attempt.getSubmittedAt()))
                .param("onTime", attempt.getSubmittedOnTime()).param("aiUsed", attempt.getAiUsed()).param("aiNote", attempt.getAiNote())
                .param("id", attempt.getId()).update();
        return attempt.toBuilder().build();
    }

    @Override
    public List<ExamAttempt> listByExam(Long examId) {
        return jdbc.sql("SELECT " + COLUMNS + " FROM exam_attempts WHERE exam_id = :exam ORDER BY started_at, id")
                .param("exam", examId).query(ROW).list();
    }

    @Override
    public Set<Long> usedVariants(Long examId, Long accountId) {
        return new HashSet<>(jdbc.sql("SELECT variant_id FROM exam_attempts WHERE exam_id = :exam AND account_id = :account AND variant_id IS NOT NULL")
                .param("exam", examId).param("account", accountId).query(Long.class).list());
    }

    @Override
    public Map<Long, Long> countParticipants(Collection<Long> examIds) {
        Map<Long, Long> counts = new HashMap<>();
        if (examIds.isEmpty()) return counts;
        jdbc.sql("SELECT exam_id, count(DISTINCT account_id) AS members FROM exam_attempts WHERE exam_id = ANY(:ids) AND status <> 'CANCELLED' GROUP BY exam_id")
                .param("ids", examIds.toArray(Long[]::new)).query((rs, row) -> counts.put(rs.getLong("exam_id"), rs.getLong("members"))).list();
        return counts;
    }

    @Override
    public int lastNumber(Long registrationId) {
        return jdbc.sql("SELECT coalesce(max(number), 0) FROM exam_attempts WHERE registration_id = :registration")
                .param("registration", registrationId).query(Integer.class).single();
    }

    @Override
    public int countStanding(Long registrationId) {
        return jdbc.sql("SELECT count(*) FROM exam_attempts WHERE registration_id = :registration AND status <> 'CANCELLED'")
                .param("registration", registrationId).query(Integer.class).single();
    }

    @Override
    public void saveAnswer(Long attemptId, String blockId, String answer, Instant when) {
        jdbc.sql("""
                        INSERT INTO exam_answers (attempt_id, block_id, answer, answered_at)
                        VALUES (:attempt, :block, :answer, :at)
                        ON CONFLICT (attempt_id, block_id) DO UPDATE SET answer = EXCLUDED.answer, answered_at = EXCLUDED.answered_at""")
                .param("attempt", attemptId).param("block", blockId).param("answer", answer).param("at", at(when)).update();
    }

    @Override
    public void deleteAnswer(Long attemptId, String blockId) {
        jdbc.sql("DELETE FROM exam_answers WHERE attempt_id = :attempt AND block_id = :block")
                .param("attempt", attemptId).param("block", blockId).update();
    }

    @Override
    public Map<String, String> answers(Long attemptId) {
        Map<String, String> answers = new HashMap<>();
        jdbc.sql("SELECT block_id, answer FROM exam_answers WHERE attempt_id = :attempt")
                .param("attempt", attemptId)
                .query((row, number) -> answers.put(row.getString("block_id"), row.getString("answer"))).list();
        return answers;
    }

    @Override
    public List<String> depositKeys(Long examId) {
        // A code answer is an object too, but of texts: only a deposit carries a size that is a number.
        return jdbc.sql("""
                        SELECT w.answer::json ->> 'key'
                          FROM exam_answers w JOIN exam_attempts a ON a.id = w.attempt_id
                         WHERE a.exam_id = :exam AND w.answer LIKE '{%' AND json_typeof(w.answer::json -> 'size') = 'number'""")
                .param("exam", examId).query(String.class).list();
    }

    @Override
    public void addSignal(Long attemptId, SignalKind kind, Instant when) {
        jdbc.sql("INSERT INTO exam_signals (attempt_id, kind, occurred_at) VALUES (:attempt, :kind, :at)")
                .param("attempt", attemptId).param("kind", kind.name()).param("at", at(when)).update();
    }

    @Override
    public Map<SignalKind, Long> signalCounts(Long attemptId) {
        Map<SignalKind, Long> counts = new EnumMap<>(SignalKind.class);
        jdbc.sql("SELECT kind, count(*) AS total FROM exam_signals WHERE attempt_id = :attempt GROUP BY kind")
                .param("attempt", attemptId)
                .query((row, number) -> counts.put(SignalKind.valueOf(row.getString("kind")), row.getLong("total"))).list();
        return counts;
    }

    @Override
    public List<ExamAttempt> findOpenWithDeadlineBefore(Instant limit) {
        return jdbc.sql("SELECT " + COLUMNS + " FROM exam_attempts WHERE status = 'IN_PROGRESS' AND deadline_at < :limit ORDER BY deadline_at, id")
                .param("limit", at(limit)).query(ROW).list();
    }
}
