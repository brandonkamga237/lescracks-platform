-- Every try of a member on a question, one row each: the progress is read from them, and so is, later,
-- the quality of the questions. choices are the positions of the options the member ticked.
CREATE TABLE question_attempts (
    id          BIGSERIAL PRIMARY KEY,
    account_id  BIGINT      NOT NULL REFERENCES accounts (id) ON DELETE CASCADE,
    question_id BIGINT      NOT NULL REFERENCES course_questions (id) ON DELETE CASCADE,
    choices     INTEGER[]   NOT NULL,
    correct     BOOLEAN     NOT NULL,
    created_at  TIMESTAMPTZ NOT NULL
);
CREATE INDEX idx_question_attempts_member ON question_attempts (account_id, question_id);
CREATE INDEX idx_question_attempts_question ON question_attempts (question_id);

-- A lesson without questions is finished by the member's own tap; one with questions is finished by its answers.
CREATE TABLE lesson_completions (
    account_id   BIGINT      NOT NULL REFERENCES accounts (id) ON DELETE CASCADE,
    lesson_id    BIGINT      NOT NULL REFERENCES course_lessons (id) ON DELETE CASCADE,
    completed_at TIMESTAMPTZ NOT NULL,
    PRIMARY KEY (account_id, lesson_id)
);
CREATE INDEX idx_lesson_completions_lesson ON lesson_completions (lesson_id);
