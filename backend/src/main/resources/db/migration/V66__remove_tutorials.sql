-- The tutorials are gone from the platform: their videos, their themes' links and everything members
-- left on them (views, likes, counters, comments with their replies and reports).
DELETE FROM content_views WHERE target_type = 'TUTORIAL';
DELETE FROM content_likes WHERE target_type = 'TUTORIAL';
DELETE FROM engagement_counters WHERE target_type = 'TUTORIAL';
DELETE FROM comments WHERE target_type = 'TUTORIAL';

ALTER TABLE content_views DROP CONSTRAINT content_views_target_check;
ALTER TABLE content_likes DROP CONSTRAINT content_likes_target_check;
ALTER TABLE engagement_counters DROP CONSTRAINT engagement_counters_target_check;
ALTER TABLE comments DROP CONSTRAINT comments_target_check;

ALTER TABLE content_views ADD CONSTRAINT content_views_target_check CHECK (target_type IN ('ARTICLE', 'EVENT', 'LESSON'));
ALTER TABLE content_likes ADD CONSTRAINT content_likes_target_check CHECK (target_type IN ('ARTICLE', 'EVENT', 'LESSON'));
ALTER TABLE engagement_counters ADD CONSTRAINT engagement_counters_target_check CHECK (target_type IN ('ARTICLE', 'EVENT', 'LESSON'));
ALTER TABLE comments ADD CONSTRAINT comments_target_check CHECK (target_type IN ('ARTICLE', 'EVENT', 'LESSON'));

DROP TABLE tutorial_tags;
DROP TABLE tutorials;
