-- A member who finds a question wrong or unclear says so; one report per member and question, the latest reason kept.
CREATE TABLE question_reports (
    account_id  BIGINT       NOT NULL REFERENCES accounts (id) ON DELETE CASCADE,
    question_id BIGINT       NOT NULL REFERENCES course_questions (id) ON DELETE CASCADE,
    reason      VARCHAR(500) NOT NULL DEFAULT '',
    created_at  TIMESTAMPTZ  NOT NULL,
    PRIMARY KEY (account_id, question_id)
);
CREATE INDEX idx_question_reports_question ON question_reports (question_id);
