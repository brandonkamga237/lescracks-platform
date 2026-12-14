-- Views are read by visitor: what a member opened, and how many new members opened anything. The
-- primary key starts with the target, so neither could use it.
CREATE INDEX content_views_visitor_idx ON content_views (visitor_key, target_type);
