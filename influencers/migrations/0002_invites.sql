-- Invitations: a teammate opens a one-time link and chooses their own name and password.
CREATE TABLE invites (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  email TEXT NOT NULL UNIQUE,
  token_hash TEXT NOT NULL UNIQUE,   -- the link's token is only ever stored hashed
  invited_by INTEGER NOT NULL,
  created_at INTEGER NOT NULL,
  expires INTEGER NOT NULL
);
