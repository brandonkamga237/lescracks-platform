-- Exams and their versions. A published version is never rewritten, so that whoever sat it can
-- be graded against what they saw; the content is one document per version.

CREATE TABLE exams (
    id         BIGSERIAL PRIMARY KEY,
    slug       VARCHAR(220) NOT NULL UNIQUE,
    title      VARCHAR(200) NOT NULL,
    created_at TIMESTAMPTZ  NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ  NOT NULL DEFAULT now()
);

CREATE TABLE exam_versions (
    id                BIGSERIAL PRIMARY KEY,
    exam_id           BIGINT      NOT NULL REFERENCES exams (id) ON DELETE CASCADE,
    number            INTEGER     NOT NULL,
    status            VARCHAR(20) NOT NULL DEFAULT 'DRAFT',
    presentation      JSONB       NOT NULL,
    content           JSONB       NOT NULL,
    duration_minutes  INTEGER     NOT NULL,
    pass_percent      INTEGER     NOT NULL,
    distinction_percent INTEGER   NOT NULL,
    result_delay_days INTEGER     NOT NULL,
    published_at      TIMESTAMPTZ,
    updated_at        TIMESTAMPTZ NOT NULL DEFAULT now(),
    CONSTRAINT exam_versions_status_check CHECK (status IN ('DRAFT', 'PUBLISHED')),
    CONSTRAINT exam_versions_number UNIQUE (exam_id, number)
);

-- One version being written at a time.
CREATE UNIQUE INDEX exam_versions_one_draft ON exam_versions (exam_id) WHERE status = 'DRAFT';
