-- Agency approval for changes a model makes in the portal.
-- Run ONCE on a database created before this feature (after 002-model-portal.sql).
-- New installs from schema.sql already include this; skip this file there.

-- A model's proposed changes to their public profile, waiting for staff review (one per model).
CREATE TABLE IF NOT EXISTS model_profile_drafts (
  model_id INT UNSIGNED NOT NULL PRIMARY KEY,
  data TEXT NOT NULL, -- JSON object of proposed public field values
  status ENUM('pending','rejected') NOT NULL DEFAULT 'pending',
  review_note VARCHAR(500) NULL,
  submitted_at DATETIME NOT NULL,
  reviewed_at DATETIME NULL,
  reviewed_by INT UNSIGNED NULL,
  CONSTRAINT fk_drafts_model FOREIGN KEY (model_id) REFERENCES models(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Photos uploaded by staff are approved straight away; photos uploaded by a model start as pending.
-- Only approved photos are ever shown on the public portfolio.
ALTER TABLE model_photos
  ADD COLUMN approval ENUM('approved','pending','rejected') NOT NULL DEFAULT 'approved' AFTER is_cover,
  ADD COLUMN review_note VARCHAR(255) NULL AFTER approval;
