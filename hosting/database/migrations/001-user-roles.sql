-- Adds admin / staff roles to an existing database.
-- Run ONCE on a database created before roles existed (phpMyAdmin → SQL, or the mysql CLI).
-- New installs from schema.sql already have this column; skip this file there.
-- Every existing account becomes an admin, so nobody loses access; demote staff afterwards on the Staf page.

ALTER TABLE users ADD COLUMN role ENUM('admin','staff') NOT NULL DEFAULT 'staff' AFTER email;
UPDATE users SET role = 'admin';
