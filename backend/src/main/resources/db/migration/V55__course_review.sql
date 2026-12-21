-- What a member has to review: each question they answered, in a box that sets when it comes back
-- (1, 3, 7 then 21 days). A question moves up a box when answered right in a review, and falls back
-- to the first when missed.
CREATE TABLE member_questions (
    account_id  BIGINT      NOT NULL REFERENCES accounts (id) ON DELETE CASCADE,
    question_id BIGINT      NOT NULL REFERENCES course_questions (id) ON DELETE CASCADE,
    box         SMALLINT    NOT NULL DEFAULT 1 CHECK (box BETWEEN 1 AND 4),
    due_at      TIMESTAMPTZ NOT NULL,
    attempts    INTEGER     NOT NULL DEFAULT 0,
    updated_at  TIMESTAMPTZ NOT NULL,
    PRIMARY KEY (account_id, question_id)
);
CREATE INDEX idx_member_questions_due ON member_questions (account_id, due_at);
CREATE INDEX idx_member_questions_question ON member_questions (question_id);

-- Answers given before the review existed start in the first box.
INSERT INTO member_questions (account_id, question_id, box, due_at, attempts, updated_at)
SELECT account_id, question_id, 1, max(created_at) + INTERVAL '1 day', count(*), max(created_at)
FROM question_attempts GROUP BY account_id, question_id;
