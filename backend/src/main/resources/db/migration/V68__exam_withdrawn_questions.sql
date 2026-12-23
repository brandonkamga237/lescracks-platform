-- A question found to be wrong after people answered it. The published version never changes: the
-- question is set aside for that version, and its points leave the total of every copy.
CREATE TABLE exam_withdrawn_questions (
    version_id   BIGINT       NOT NULL REFERENCES exam_versions (id) ON DELETE CASCADE,
    block_id     VARCHAR(100) NOT NULL,
    withdrawn_at TIMESTAMPTZ  NOT NULL,
    PRIMARY KEY (version_id, block_id)
);
