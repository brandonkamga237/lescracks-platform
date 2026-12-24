-- What a surprise event gives. Files and covers live in the private bucket: only their keys are here.
CREATE TABLE surprise_items (
    id             BIGSERIAL PRIMARY KEY,
    title          VARCHAR(200)  NOT NULL,
    description    VARCHAR(2000) NOT NULL DEFAULT '',
    author         VARCHAR(200)  NOT NULL DEFAULT '',
    kind           VARCHAR(20)   NOT NULL,
    category_id    BIGINT        REFERENCES categories (id),
    pages          INTEGER       CHECK (pages > 0),
    language       VARCHAR(2)    CHECK (language IN ('fr', 'en')),
    cover_key      VARCHAR(300),
    file_key       VARCHAR(300)  NOT NULL,
    file_format    VARCHAR(10)   NOT NULL,
    file_size      BIGINT        NOT NULL CHECK (file_size > 0),
    -- Known in advance, it lets the whole collection be streamed as one archive of a known size.
    file_crc32     BIGINT        NOT NULL,
    position       INTEGER       NOT NULL,
    published      BOOLEAN       NOT NULL DEFAULT FALSE,
    download_count BIGINT        NOT NULL DEFAULT 0,
    created_at     TIMESTAMPTZ   NOT NULL,
    updated_at     TIMESTAMPTZ   NOT NULL,
    CONSTRAINT surprise_items_kind_check CHECK (kind IN ('BOOK', 'GUIDE', 'DOCUMENT', 'COURSE_MATERIAL', 'OTHER'))
);

CREATE INDEX surprise_items_category_idx ON surprise_items (category_id);
CREATE INDEX surprise_items_position_idx ON surprise_items (position);
