-- Roles: admins invite and remove people and change roles; members do everything else.
-- The account that set the dashboard up (the oldest one) becomes the first admin.
ALTER TABLE users ADD COLUMN role TEXT NOT NULL DEFAULT 'member';
UPDATE users SET role = 'admin' WHERE id = (SELECT MIN(id) FROM users);
ALTER TABLE invites ADD COLUMN role TEXT NOT NULL DEFAULT 'member';
