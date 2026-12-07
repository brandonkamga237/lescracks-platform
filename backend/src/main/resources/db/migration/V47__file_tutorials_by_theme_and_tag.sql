-- Tutorials are browsed like the blog: a theme, free tags, and an address of their own.
ALTER TABLE tutorials ADD COLUMN slug VARCHAR(220);
ALTER TABLE tutorials ADD COLUMN category_id BIGINT REFERENCES categories (id) ON DELETE RESTRICT;
UPDATE tutorials SET slug = 'tutoriel-' || id, category_id = (SELECT min(id) FROM categories);
ALTER TABLE tutorials ALTER COLUMN slug SET NOT NULL;
ALTER TABLE tutorials ALTER COLUMN category_id SET NOT NULL;
ALTER TABLE tutorials ADD CONSTRAINT tutorials_slug_unique UNIQUE (slug);
CREATE INDEX idx_tutorials_category ON tutorials (category_id);

CREATE TABLE tutorial_tags (
    tutorial_id BIGINT NOT NULL REFERENCES tutorials (id) ON DELETE CASCADE,
    tag_id      BIGINT NOT NULL REFERENCES tags (id) ON DELETE CASCADE,
    PRIMARY KEY (tutorial_id, tag_id)
);
CREATE INDEX idx_tutorial_tags_tag ON tutorial_tags (tag_id);
