-- Earlier codes of an influencer's link. When a code is changed (usually shortened), the link already shared keeps
-- working and keeps counting for the same influencer.
CREATE TABLE aliases (
  slug TEXT PRIMARY KEY,
  influencer_id INTEGER NOT NULL,
  created_at INTEGER NOT NULL
);
CREATE INDEX aliases_influencer ON aliases (influencer_id);
