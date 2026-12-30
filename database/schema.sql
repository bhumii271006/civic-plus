-- =====================================================================
-- Civic Plus - Community Problem Reporting Database Schema
-- Database Engine: MySQL 8.0+
-- Character Set:   utf8mb4 / utf8mb4_unicode_ci
-- =====================================================================

CREATE DATABASE IF NOT EXISTS civic_plus_db
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE civic_plus_db;

-- ---------------------------------------------------------------------
-- TABLE 1: admins
-- Stores authorized administrator accounts (BCrypt password hashes only)
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS admins (
  id BIGINT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  email VARCHAR(150) NOT NULL,
  password VARCHAR(255) NOT NULL,
  role VARCHAR(30) NOT NULL DEFAULT 'ADMIN',
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT uk_admins_email UNIQUE (email)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ---------------------------------------------------------------------
-- TABLE 2: animal_reports
-- Stores citizen-submitted animal welfare / stray / cruelty reports
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS animal_reports (
  id BIGINT AUTO_INCREMENT PRIMARY KEY,
  report_id VARCHAR(40) NOT NULL,
  citizen_name VARCHAR(100) NOT NULL,
  mobile_number VARCHAR(15) NOT NULL,
  email VARCHAR(150) NULL,
  animal_category VARCHAR(50) NOT NULL,
  animal_type VARCHAR(100) NULL,
  description TEXT NOT NULL,
  image_path VARCHAR(500) NOT NULL,
  address VARCHAR(500) NOT NULL,
  latitude DECIMAL(10,7) NULL,
  longitude DECIMAL(10,7) NULL,
  status VARCHAR(30) NOT NULL DEFAULT 'PENDING',
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT uk_animal_reports_report_id UNIQUE (report_id),
  INDEX idx_animal_reports_status (status),
  INDEX idx_animal_reports_category (animal_category),
  INDEX idx_animal_reports_created_at (created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ---------------------------------------------------------------------
-- TABLE 3: location_reports
-- Stores citizen-submitted public infrastructure / location reports
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS location_reports (
  id BIGINT AUTO_INCREMENT PRIMARY KEY,
  report_id VARCHAR(40) NOT NULL,
  citizen_name VARCHAR(100) NOT NULL,
  mobile_number VARCHAR(15) NOT NULL,
  email VARCHAR(150) NULL,
  issue_category VARCHAR(80) NOT NULL,
  issue_title VARCHAR(150) NOT NULL,
  description TEXT NOT NULL,
  image_path VARCHAR(500) NOT NULL,
  address VARCHAR(500) NOT NULL,
  locality VARCHAR(150) NULL,
  latitude DECIMAL(10,7) NULL,
  longitude DECIMAL(10,7) NULL,
  status VARCHAR(30) NOT NULL DEFAULT 'PENDING',
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT uk_location_reports_report_id UNIQUE (report_id),
  INDEX idx_location_reports_status (status),
  INDEX idx_location_reports_category (issue_category),
  INDEX idx_location_reports_created_at (created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ---------------------------------------------------------------------
-- TABLE 4: report_status_history
-- Audit trail of every status change for both animal & location reports
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS report_status_history (
  id BIGINT AUTO_INCREMENT PRIMARY KEY,
  report_id VARCHAR(40) NOT NULL,
  report_type VARCHAR(30) NOT NULL,
  previous_status VARCHAR(30) NULL,
  new_status VARCHAR(30) NOT NULL,
  changed_by BIGINT NULL,
  remarks TEXT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_status_history_report_id (report_id),
  INDEX idx_status_history_created_at (created_at),
  INDEX idx_status_history_report_created (report_id, created_at),
  CONSTRAINT fk_status_history_admin
    FOREIGN KEY (changed_by) REFERENCES admins(id)
    ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ---------------------------------------------------------------------
-- TABLE 5: contact_messages
-- Stores messages submitted via the Contact Us page
-- Migration for existing DB:
--   ALTER TABLE contact_messages ADD COLUMN is_read BOOLEAN NOT NULL DEFAULT FALSE;
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS contact_messages (
  id BIGINT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  email VARCHAR(150) NOT NULL,
  subject VARCHAR(200) NOT NULL,
  message TEXT NOT NULL,
  is_read BOOLEAN NOT NULL DEFAULT FALSE,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_contact_messages_created_at (created_at),
  INDEX idx_contact_messages_is_read (is_read)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
