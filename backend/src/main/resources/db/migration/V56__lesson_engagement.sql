-- Lessons can be viewed, liked and commented on like any other content.
ALTER TABLE content_views DROP CONSTRAINT content_views_target_check;
ALTER TABLE content_likes DROP CONSTRAINT content_likes_target_check;
ALTER TABLE engagement_counters DROP CONSTRAINT engagement_counters_target_check;
ALTER TABLE comments DROP CONSTRAINT comments_target_check;

ALTER TABLE content_views ADD CONSTRAINT content_views_target_check CHECK (target_type IN ('ARTICLE', 'EVENT', 'TUTORIAL', 'LESSON'));
ALTER TABLE content_likes ADD CONSTRAINT content_likes_target_check CHECK (target_type IN ('ARTICLE', 'EVENT', 'TUTORIAL', 'LESSON'));
ALTER TABLE engagement_counters ADD CONSTRAINT engagement_counters_target_check CHECK (target_type IN ('ARTICLE', 'EVENT', 'TUTORIAL', 'LESSON'));
ALTER TABLE comments ADD CONSTRAINT comments_target_check CHECK (target_type IN ('ARTICLE', 'EVENT', 'TUTORIAL', 'LESSON'));
