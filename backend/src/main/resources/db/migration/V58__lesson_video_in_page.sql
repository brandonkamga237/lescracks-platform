-- A lesson is written like an article: its video is a block of the page, placed where the author
-- wants it, not a field of its own. A video already set moves to the top of the page.
UPDATE course_lessons
SET body = '::video[](' || video_url || E')\n\n' || body
WHERE video_url IS NOT NULL AND video_url <> '';

ALTER TABLE course_lessons DROP COLUMN video_url;
