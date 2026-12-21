-- What each candidate is handed: a file of their own and, for every short answer, the answer expected
-- from that file. They are made outside the platform and imported; the answers never leave the back office.

CREATE TABLE exam_variants (
    id         BIGSERIAL PRIMARY KEY,
    exam_id    BIGINT       NOT NULL REFERENCES exams (id) ON DELETE CASCADE,
    label      VARCHAR(60)  NOT NULL,
    file_key   VARCHAR(100),
    file_name  VARCHAR(200),
    file_size  BIGINT,
    answers    JSONB        NOT NULL,
    created_at TIMESTAMPTZ  NOT NULL DEFAULT now(),
    -- Also the index of the exam's variants.
    CONSTRAINT exam_variants_label UNIQUE (exam_id, label),
    CONSTRAINT exam_variants_file CHECK ((file_key IS NULL) = (file_name IS NULL) AND (file_key IS NULL) = (file_size IS NULL))
);
