-- A passed exam earns a certificate, issued when its result is published. It is tied to the exam
-- and to the attempt that earned it, valid three years, and read by whoever holds its code.

ALTER TABLE certificates DROP CONSTRAINT certificates_kind_check;
ALTER TABLE certificates ADD CONSTRAINT certificates_kind_check
    CHECK (kind IN ('PARTICIPATION', 'WINNER', 'PODIUM', 'AMBASSADOR', 'EXAM'));

ALTER TABLE certificates ADD COLUMN exam_id BIGINT REFERENCES exams (id) ON DELETE SET NULL;
ALTER TABLE certificates ADD COLUMN attempt_id BIGINT REFERENCES exam_attempts (id) ON DELETE SET NULL;
ALTER TABLE certificates ADD COLUMN distinction BOOLEAN NOT NULL DEFAULT FALSE;
ALTER TABLE certificates ADD COLUMN expires_at TIMESTAMPTZ;

-- One live certificate per person and exam; a revoked one does not stop the next from being earned.
CREATE UNIQUE INDEX certificates_one_per_exam ON certificates (user_id, exam_id) WHERE exam_id IS NOT NULL AND status <> 'REVOKED';
CREATE INDEX certificates_exam_idx ON certificates (exam_id) WHERE exam_id IS NOT NULL;
CREATE INDEX certificates_attempt_idx ON certificates (attempt_id) WHERE attempt_id IS NOT NULL;
