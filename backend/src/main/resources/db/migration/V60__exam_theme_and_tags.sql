-- An exam is filed under a theme and tags, like an article, so that the list can be narrowed.
-- The theme may be missing while the exam is being written.

ALTER TABLE exams ADD COLUMN category_id BIGINT REFERENCES categories (id) ON DELETE RESTRICT;
CREATE INDEX idx_exams_category ON exams (category_id);

CREATE TABLE exam_tags (
    exam_id BIGINT NOT NULL REFERENCES exams (id) ON DELETE CASCADE,
    tag_id  BIGINT NOT NULL REFERENCES tags (id) ON DELETE CASCADE,
    PRIMARY KEY (exam_id, tag_id)
);
CREATE INDEX idx_exam_tags_tag ON exam_tags (tag_id);
