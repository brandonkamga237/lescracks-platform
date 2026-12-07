-- A tutorial has no interviewee; the name stays readable in the description of the old rows.
UPDATE tutorials SET description = description || E'\n\nAvec ' || guest WHERE guest IS NOT NULL;
ALTER TABLE tutorials DROP COLUMN guest;
