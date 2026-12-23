-- The team takes a published exam offline without losing it: nobody signs up or starts any more,
-- while the attempts under way finish and the certificates stay checkable.
ALTER TABLE exams ADD COLUMN retired_at TIMESTAMPTZ;
