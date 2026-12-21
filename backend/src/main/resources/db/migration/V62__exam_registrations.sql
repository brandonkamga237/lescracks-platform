-- A member signed up for an exam. The team opens the access, which reserves one of the exam's
-- variants for them (an exam without variants reserves nothing); a refusal or a withdrawal frees it.

CREATE TABLE exam_registrations (
    id         BIGSERIAL PRIMARY KEY,
    exam_id    BIGINT      NOT NULL REFERENCES exams (id) ON DELETE CASCADE,
    account_id BIGINT      NOT NULL REFERENCES accounts (id) ON DELETE CASCADE,
    status     VARCHAR(20) NOT NULL DEFAULT 'PENDING',
    variant_id BIGINT      REFERENCES exam_variants (id) ON DELETE SET NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    decided_at TIMESTAMPTZ,
    CONSTRAINT exam_registrations_status_check CHECK (status IN ('PENDING', 'OPEN', 'REFUSED', 'WITHDRAWN')),
    CONSTRAINT exam_registrations_once UNIQUE (exam_id, account_id)
);

CREATE INDEX idx_exam_registrations_account ON exam_registrations (account_id);
-- A variant belongs to one candidate at a time.
CREATE UNIQUE INDEX exam_registrations_one_variant ON exam_registrations (variant_id) WHERE variant_id IS NOT NULL;
CREATE INDEX idx_exam_registrations_exam_status ON exam_registrations (exam_id, status);
