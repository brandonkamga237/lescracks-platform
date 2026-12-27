-- What members think of a course: one rating each, from one to five stars, with a comment for the team
-- when they have something to say. Rating again replaces the first.
CREATE TABLE course_ratings (
    course_id  BIGINT        NOT NULL REFERENCES courses (id) ON DELETE CASCADE,
    account_id BIGINT        NOT NULL REFERENCES accounts (id) ON DELETE CASCADE,
    stars      SMALLINT      NOT NULL CHECK (stars BETWEEN 1 AND 5),
    comment    VARCHAR(1000) NOT NULL DEFAULT '',
    created_at TIMESTAMPTZ   NOT NULL,
    updated_at TIMESTAMPTZ   NOT NULL,
    PRIMARY KEY (course_id, account_id)
);
CREATE INDEX idx_course_ratings_account ON course_ratings (account_id);
-- The team reads the latest first, over every course.
CREATE INDEX idx_course_ratings_latest ON course_ratings (updated_at DESC, course_id, account_id);
