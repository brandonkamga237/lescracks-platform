-- A lesson is not of a kind: its page holds whatever the author puts in it, text, video,
-- questions, in any order.
ALTER TABLE course_lessons DROP COLUMN kind;
