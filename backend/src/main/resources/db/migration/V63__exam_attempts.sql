-- A candidate sitting an exam. The attempt is pinned to the published version it started with and
-- to the variant kept for the candidate; the server owns the clock (deadline_at), so leaving and
-- coming back, even from another device, never changes the time left.

ALTER TABLE exam_registrations DROP CONSTRAINT exam_registrations_status_check;
ALTER TABLE exam_registrations ADD CONSTRAINT exam_registrations_status_check
    CHECK (status IN ('PENDING', 'OPEN', 'REFUSED', 'WITHDRAWN', 'SITTING'));

CREATE TABLE exam_attempts (
    id              BIGSERIAL PRIMARY KEY,
    registration_id BIGINT      NOT NULL REFERENCES exam_registrations (id) ON DELETE CASCADE,
    exam_id         BIGINT      NOT NULL REFERENCES exams (id) ON DELETE CASCADE,
    account_id      BIGINT      NOT NULL REFERENCES accounts (id) ON DELETE CASCADE,
    version_id      BIGINT      NOT NULL REFERENCES exam_versions (id),
    variant_id      BIGINT      REFERENCES exam_variants (id) ON DELETE SET NULL,
    number          INT         NOT NULL DEFAULT 1,
    status          VARCHAR(20) NOT NULL DEFAULT 'IN_PROGRESS',
    started_at      TIMESTAMPTZ NOT NULL,
    deadline_at     TIMESTAMPTZ NOT NULL,
    submitted_at    TIMESTAMPTZ,
    submitted_on_time BOOLEAN,
    ai_used         BOOLEAN,
    ai_note         VARCHAR(2000),
    CONSTRAINT exam_attempts_status_check CHECK (status IN ('IN_PROGRESS', 'SUBMITTED', 'CANCELLED')),
    CONSTRAINT exam_attempts_once UNIQUE (registration_id, number)
);

CREATE INDEX idx_exam_attempts_account ON exam_attempts (account_id);
CREATE INDEX idx_exam_attempts_exam_status ON exam_attempts (exam_id, status);
-- The scheduler looks for the attempts whose time ran out.
CREATE INDEX idx_exam_attempts_open_deadline ON exam_attempts (deadline_at) WHERE status = 'IN_PROGRESS';

-- The last answer saved for each block; the answer itself is JSON, shaped by the type of the block.
CREATE TABLE exam_answers (
    attempt_id  BIGINT       NOT NULL REFERENCES exam_attempts (id) ON DELETE CASCADE,
    block_id    VARCHAR(100) NOT NULL,
    answer      TEXT         NOT NULL,
    answered_at TIMESTAMPTZ  NOT NULL,
    PRIMARY KEY (attempt_id, block_id)
);

-- What the candidate was told is recorded: leaving the tab, a paste that was refused.
CREATE TABLE exam_signals (
    id          BIGSERIAL PRIMARY KEY,
    attempt_id  BIGINT      NOT NULL REFERENCES exam_attempts (id) ON DELETE CASCADE,
    kind        VARCHAR(20) NOT NULL,
    occurred_at TIMESTAMPTZ NOT NULL,
    CONSTRAINT exam_signals_kind_check CHECK (kind IN ('TAB_LEFT', 'PASTE_REFUSED'))
);

CREATE INDEX idx_exam_signals_attempt ON exam_signals (attempt_id);
