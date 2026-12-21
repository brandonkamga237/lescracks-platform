-- Grading and results. A grade is the points of one question of one attempt: given by the platform
-- (automatic), proposed by it and waiting for a grader (suggested), or set by a grader (manual).
-- A result exists only once the team published it; it freezes the score and what the candidate may see.

CREATE TABLE exam_grades (
    attempt_id BIGINT       NOT NULL REFERENCES exam_attempts (id) ON DELETE CASCADE,
    block_id   VARCHAR(100) NOT NULL,
    points     INT          NOT NULL CHECK (points >= 0),
    source     VARCHAR(10)  NOT NULL,
    comment    VARCHAR(2000),
    graded_at  TIMESTAMPTZ  NOT NULL,
    PRIMARY KEY (attempt_id, block_id),
    CONSTRAINT exam_grades_source_check CHECK (source IN ('AUTO', 'SUGGESTED', 'MANUAL'))
);

CREATE TABLE exam_results (
    attempt_id          BIGINT      PRIMARY KEY REFERENCES exam_attempts (id) ON DELETE CASCADE,
    points              INT         NOT NULL,
    max_points          INT         NOT NULL,
    percent             INT         NOT NULL,
    passed              BOOLEAN     NOT NULL,
    distinction         BOOLEAN     NOT NULL,
    steps               TEXT        NOT NULL,
    published_at        TIMESTAMPTZ NOT NULL,
    review_requested_at TIMESTAMPTZ
);

-- After a failed attempt the access opens again, with another variant, once this date has come.
ALTER TABLE exam_registrations ADD COLUMN opens_at TIMESTAMPTZ;
