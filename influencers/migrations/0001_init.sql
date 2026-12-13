-- Confiance influencer links: who we work with, every click on their link, and the downloads credited to them.
CREATE TABLE influencers (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  slug TEXT NOT NULL UNIQUE,            -- the link code: https://<host>/<slug>
  name TEXT NOT NULL,
  network TEXT NOT NULL DEFAULT 'other', -- instagram, tiktok, facebook, youtube, snapchat, x, whatsapp, other
  handle TEXT NOT NULL DEFAULT '',
  notes TEXT NOT NULL DEFAULT '',
  active INTEGER NOT NULL DEFAULT 1,     -- 0 = paused: the link still opens the stores, clicks are not counted
  created_at INTEGER NOT NULL
);

CREATE TABLE clicks (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  influencer_id INTEGER NOT NULL,
  ts INTEGER NOT NULL,                   -- unix seconds
  day TEXT NOT NULL,                     -- YYYY-MM-DD in the TIMEZONE variable
  os TEXT NOT NULL,                      -- ios | android | other
  dest TEXT NOT NULL,                    -- appstore | play | landing
  source TEXT NOT NULL DEFAULT 'direct', -- instagram, tiktok, qr, a referring site, direct
  country TEXT,
  city TEXT,
  visitor TEXT NOT NULL,                 -- salted hash of address + browser, to count unique people
  ip_hash TEXT NOT NULL                  -- salted hash of the address, to match an install to a click
);
CREATE INDEX clicks_influencer_day ON clicks (influencer_id, day);
CREATE INDEX clicks_day ON clicks (day);
CREATE INDEX clicks_ip ON clicks (ip_hash, ts);

CREATE TABLE installs (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  influencer_id INTEGER NOT NULL,
  ts INTEGER NOT NULL,
  day TEXT NOT NULL,
  platform TEXT NOT NULL,                -- ios | android | unknown
  method TEXT NOT NULL,                  -- referrer (Play install referrer) | match (same address as a click) | code | manual
  count INTEGER NOT NULL DEFAULT 1,
  device_id TEXT UNIQUE,                 -- sent by the app; one install per device
  note TEXT NOT NULL DEFAULT ''
);
CREATE INDEX installs_influencer_day ON installs (influencer_id, day);

CREATE TABLE settings (key TEXT PRIMARY KEY, value TEXT NOT NULL);

CREATE TABLE users (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  email TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  pass TEXT NOT NULL,
  created_at INTEGER NOT NULL
);
CREATE TABLE sessions (token_hash TEXT PRIMARY KEY, user_id INTEGER NOT NULL, expires INTEGER NOT NULL);
CREATE TABLE login_attempts (ip_hash TEXT NOT NULL, ts INTEGER NOT NULL);
CREATE INDEX login_attempts_ip ON login_attempts (ip_hash, ts);
