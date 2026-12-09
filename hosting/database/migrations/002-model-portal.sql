-- Model portal + public portfolio.
-- Run ONCE on a database created before this feature (after 001-user-roles.sql).
-- New installs from schema.sql already include all of this; skip this file there.

ALTER TABLE models
  ADD COLUMN bio TEXT NULL AFTER instagram,
  ADD COLUMN slug VARCHAR(120) NULL AFTER bio,
  ADD COLUMN is_public TINYINT(1) NOT NULL DEFAULT 0 AFTER slug,
  ADD UNIQUE INDEX idx_models_slug (slug);

-- One login per model, used for the model portal only (separate from staff accounts).
CREATE TABLE IF NOT EXISTS model_accounts (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  model_id INT UNSIGNED NOT NULL UNIQUE,
  email VARCHAR(190) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  last_login_at DATETIME NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_accounts_model FOREIGN KEY (model_id) REFERENCES models(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- One-time invite links staff send to a model. Only a SHA-256 hash of the token is stored.
CREATE TABLE IF NOT EXISTS model_invites (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  model_id INT UNSIGNED NOT NULL,
  token_hash CHAR(64) NOT NULL UNIQUE,
  expires_at DATETIME NOT NULL,
  used_at DATETIME NULL,
  created_by INT UNSIGNED NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_invites_model (model_id),
  CONSTRAINT fk_invites_model FOREIGN KEY (model_id) REFERENCES models(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
