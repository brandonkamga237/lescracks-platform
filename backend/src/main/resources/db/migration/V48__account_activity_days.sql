-- One row per member per day they used the platform. accounts.last_seen_at keeps only the latest
-- visit, so who came back, and when, could not be told. History starts with this table: nothing
-- earlier is known, and nothing is backfilled.
CREATE TABLE account_activity_days (
    account_id BIGINT NOT NULL REFERENCES accounts (id) ON DELETE CASCADE,
    day        DATE   NOT NULL,
    PRIMARY KEY (account_id, day)
);

-- Weekly actives read a range of days across all members.
CREATE INDEX account_activity_days_day_idx ON account_activity_days (day);
