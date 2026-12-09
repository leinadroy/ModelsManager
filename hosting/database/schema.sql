-- Model Agency Manager — MySQL 5.7+ / MariaDB 10.3+
-- Import this file into an empty database (phpMyAdmin → Import, or the mysql CLI).

SET NAMES utf8mb4;

CREATE TABLE IF NOT EXISTS users (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  email VARCHAR(190) NOT NULL UNIQUE,
  role ENUM('admin','staff') NOT NULL DEFAULT 'staff',
  password_hash VARCHAR(255) NOT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS login_attempts (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  ip VARCHAR(45) NOT NULL,
  email VARCHAR(190) NOT NULL,
  attempted_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_attempts (ip, attempted_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS models (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(150) NOT NULL,
  gender VARCHAR(20) NULL,
  birth_date DATE NULL,
  category VARCHAR(50) NULL,
  status ENUM('active','inactive') NOT NULL DEFAULT 'active',
  height_cm SMALLINT UNSIGNED NULL,
  bust_cm SMALLINT UNSIGNED NULL,
  waist_cm SMALLINT UNSIGNED NULL,
  hips_cm SMALLINT UNSIGNED NULL,
  shoe_size VARCHAR(10) NULL,
  hair_color VARCHAR(50) NULL,
  eye_color VARCHAR(50) NULL,
  phone VARCHAR(50) NULL,
  email VARCHAR(190) NULL,
  instagram VARCHAR(100) NULL,
  bio TEXT NULL,
  slug VARCHAR(120) NULL UNIQUE,
  is_public TINYINT(1) NOT NULL DEFAULT 0,
  notes TEXT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_models_status (status, name)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Model portal login (separate from staff accounts).
CREATE TABLE IF NOT EXISTS model_accounts (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  model_id INT UNSIGNED NOT NULL UNIQUE,
  email VARCHAR(190) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  last_login_at DATETIME NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_accounts_model FOREIGN KEY (model_id) REFERENCES models(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- One-time invite links for the model portal. Only a SHA-256 hash of the token is stored.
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

CREATE TABLE IF NOT EXISTS model_photos (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  model_id INT UNSIGNED NOT NULL,
  file_name VARCHAR(100) NOT NULL,
  is_cover TINYINT(1) NOT NULL DEFAULT 0,
  -- Staff uploads are approved straight away; model uploads start as pending. Only approved photos go public.
  approval ENUM('approved','pending','rejected') NOT NULL DEFAULT 'approved',
  review_note VARCHAR(255) NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_photos_model (model_id),
  CONSTRAINT fk_photos_model FOREIGN KEY (model_id) REFERENCES models(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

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

CREATE TABLE IF NOT EXISTS clients (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(150) NOT NULL,
  company VARCHAR(150) NULL,
  email VARCHAR(190) NULL,
  phone VARCHAR(50) NULL,
  notes TEXT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS bookings (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  model_id INT UNSIGNED NOT NULL,
  client_id INT UNSIGNED NOT NULL,
  title VARCHAR(200) NOT NULL,
  location VARCHAR(200) NULL,
  start_at DATETIME NOT NULL,
  end_at DATETIME NOT NULL,
  rate BIGINT UNSIGNED NOT NULL DEFAULT 0,
  status ENUM('option','confirmed','completed','cancelled') NOT NULL DEFAULT 'option',
  notes TEXT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_bookings_model_time (model_id, start_at, end_at),
  INDEX idx_bookings_start (start_at),
  CONSTRAINT fk_bookings_model FOREIGN KEY (model_id) REFERENCES models(id) ON DELETE RESTRICT,
  CONSTRAINT fk_bookings_client FOREIGN KEY (client_id) REFERENCES clients(id) ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
