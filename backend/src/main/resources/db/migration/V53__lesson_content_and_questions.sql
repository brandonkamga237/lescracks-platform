-- What a lesson holds besides its title and type: the written page (Markdown, with each question
-- reduced to a reference), the video of a video lesson and the objective of an exercise. They stay
-- on the lesson row; the lists of a course never select them.
ALTER TABLE course_lessons
    ADD COLUMN body      TEXT          NOT NULL DEFAULT '',
    ADD COLUMN video_url VARCHAR(1000),
    ADD COLUMN objective VARCHAR(600)  NOT NULL DEFAULT '';

-- A question lives apart from the page so its right answers never travel with the text a reader
-- gets. `question_key` is chosen by the editor and survives rewording, so what members did on a
-- question outlives an edit of its statement.
CREATE TABLE course_questions (
    id           BIGSERIAL PRIMARY KEY,
    lesson_id    BIGINT       NOT NULL REFERENCES course_lessons (id) ON DELETE CASCADE,
    question_key VARCHAR(40)  NOT NULL,
    position     INTEGER      NOT NULL,
    form         VARCHAR(20)  NOT NULL CHECK (form IN ('SINGLE', 'MULTIPLE')),
    stem         TEXT         NOT NULL,
    -- [{"text": "...", "correct": true}, ...] in the order the author wrote them
    options      JSONB        NOT NULL,
    explanation  TEXT         NOT NULL,
    created_at   TIMESTAMPTZ  NOT NULL,
    updated_at   TIMESTAMPTZ  NOT NULL,
    CONSTRAINT course_questions_key UNIQUE (lesson_id, question_key)
);
CREATE INDEX idx_course_questions_order ON course_questions (lesson_id, position);
