-- The Talk becomes the tutorials: the same YouTube references under their new name.
ALTER TABLE talk_videos RENAME TO tutorials;
ALTER SEQUENCE talk_videos_id_seq RENAME TO tutorials_id_seq;
ALTER INDEX talk_videos_pkey RENAME TO tutorials_pkey;
ALTER INDEX idx_talk_videos_status_published_at RENAME TO idx_tutorials_status_published_at;

-- An interview is not a tutorial: whatever was there waits in draft until an admin decides.
UPDATE tutorials SET status = 'DRAFT';

ALTER TABLE content_views DROP CONSTRAINT content_views_target_check;
ALTER TABLE content_likes DROP CONSTRAINT content_likes_target_check;
ALTER TABLE engagement_counters DROP CONSTRAINT engagement_counters_target_check;
ALTER TABLE comments DROP CONSTRAINT comments_target_check;

UPDATE content_views SET target_type = 'TUTORIAL' WHERE target_type = 'TALK';
UPDATE content_likes SET target_type = 'TUTORIAL' WHERE target_type = 'TALK';
UPDATE engagement_counters SET target_type = 'TUTORIAL' WHERE target_type = 'TALK';
UPDATE comments SET target_type = 'TUTORIAL' WHERE target_type = 'TALK';

ALTER TABLE content_views ADD CONSTRAINT content_views_target_check CHECK (target_type IN ('ARTICLE', 'EVENT', 'TUTORIAL'));
ALTER TABLE content_likes ADD CONSTRAINT content_likes_target_check CHECK (target_type IN ('ARTICLE', 'EVENT', 'TUTORIAL'));
ALTER TABLE engagement_counters ADD CONSTRAINT engagement_counters_target_check CHECK (target_type IN ('ARTICLE', 'EVENT', 'TUTORIAL'));
ALTER TABLE comments ADD CONSTRAINT comments_target_check CHECK (target_type IN ('ARTICLE', 'EVENT', 'TUTORIAL'));
