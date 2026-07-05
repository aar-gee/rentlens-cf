-- One-time submit tokens for duplicate-submit prevention (browser back / repost).
-- Token is minted when /submit renders, stored in a hidden input across the
-- flow, and consumed at the final persist boundary. Re-posting the same token
-- replays the original success state instead of inserting a duplicate row.

CREATE TABLE submission_tokens (
    token          TEXT PRIMARY KEY,
    created_at     TEXT NOT NULL DEFAULT (datetime('now')),
    consumed_at    TEXT,
    submission_id  TEXT REFERENCES submissions (id) ON DELETE SET NULL
);

CREATE INDEX submission_tokens_created_idx ON submission_tokens (created_at DESC);
