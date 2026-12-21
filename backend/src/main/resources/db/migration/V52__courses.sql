-- A course: a list of lessons, filed under a theme and tags like a tutorial. The theme may be missing
-- while it is a draft; publishing asks for it.
CREATE TABLE courses (
    id             BIGSERIAL PRIMARY KEY,
    slug           VARCHAR(220)  NOT NULL UNIQUE,
    title          VARCHAR(160)  NOT NULL,
    summary        VARCHAR(600)  NOT NULL DEFAULT '',
    prerequisites  VARCHAR(300)  NOT NULL DEFAULT '',
    cover_image    VARCHAR(1000),
    category_id    BIGINT        REFERENCES categories (id) ON DELETE RESTRICT,
    next_course_id BIGINT        REFERENCES courses (id) ON DELETE SET NULL,
    status         VARCHAR(20)   NOT NULL DEFAULT 'DRAFT' CHECK (status IN ('DRAFT', 'PUBLISHED')),
    published_at   TIMESTAMPTZ,
    created_at     TIMESTAMPTZ   NOT NULL,
    updated_at     TIMESTAMPTZ   NOT NULL
);
CREATE INDEX idx_courses_category ON courses (category_id);
CREATE INDEX idx_courses_next ON courses (next_course_id);
CREATE INDEX idx_courses_status_published_at ON courses (status, published_at DESC);

CREATE TABLE course_tags (
    course_id BIGINT NOT NULL REFERENCES courses (id) ON DELETE CASCADE,
    tag_id    BIGINT NOT NULL REFERENCES tags (id) ON DELETE CASCADE,
    PRIMARY KEY (course_id, tag_id)
);
CREATE INDEX idx_course_tags_tag ON course_tags (tag_id);

CREATE TABLE course_lessons (
    id         BIGSERIAL PRIMARY KEY,
    course_id  BIGINT       NOT NULL REFERENCES courses (id) ON DELETE CASCADE,
    slug       VARCHAR(220) NOT NULL,
    position   INTEGER      NOT NULL,
    kind       VARCHAR(20)  NOT NULL CHECK (kind IN ('READING', 'VIDEO', 'EXERCISE')),
    title      VARCHAR(160) NOT NULL,
    created_at TIMESTAMPTZ  NOT NULL,
    updated_at TIMESTAMPTZ  NOT NULL,
    -- A lesson's address is the course's plus this one: it must stay unique within the course.
    CONSTRAINT course_lessons_slug UNIQUE (course_id, slug)
);
-- Also the index of a course's lessons, in reading order.
CREATE INDEX idx_course_lessons_order ON course_lessons (course_id, position);
