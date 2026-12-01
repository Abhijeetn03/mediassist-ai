-- ============================================================
--  MediAssist MySQL Database Schema
--  Run this entire file in MySQL Workbench or CLI:
--     mysql -u root -p < server/schema.sql
-- ============================================================

CREATE DATABASE IF NOT EXISTS mediassist CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE mediassist;

-- ─────────────────────────────────────────────
--  1. USERS  (patients / healthcare workers)
-- ─────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS users (
  id          INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  name        VARCHAR(120)        NOT NULL,
  email       VARCHAR(180)        NOT NULL UNIQUE,
  phone       VARCHAR(20)         NOT NULL UNIQUE,
  password    VARCHAR(255)        NOT NULL,
  role        ENUM('patient','doctor','admin') NOT NULL DEFAULT 'patient',
  dob         DATE,
  gender      ENUM('male','female','other'),
  address     TEXT,
  created_at  DATETIME            NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at  DATETIME            NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- ─────────────────────────────────────────────
--  2. PATIENTS  (extended profile)
-- ─────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS patients (
  id              INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  user_id         INT UNSIGNED        NOT NULL UNIQUE,
  blood_group     VARCHAR(10),
  allergies       TEXT,
  chronic_diseases TEXT,
  emergency_contact VARCHAR(20),
  created_at      DATETIME            NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at      DATETIME            NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

-- ─────────────────────────────────────────────
--  3. TRIAGE RECORDS
-- ─────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS triage_records (
  id                INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  user_id           INT UNSIGNED,
  session_id        VARCHAR(36)        NOT NULL,
  symptom_input     TEXT               NOT NULL,
  language          VARCHAR(40)        NOT NULL DEFAULT 'English',
  triage_level      ENUM('EMERGENCY','CONSULT_DOCTOR','SELF_CARE') NOT NULL,
  confidence_score  TINYINT UNSIGNED   NOT NULL,
  extracted_symptoms JSON,
  probable_conditions JSON,
  recommendation    TEXT,
  ai_powered        TINYINT(1)         NOT NULL DEFAULT 0,
  created_at        DATETIME           NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL
);

-- ─────────────────────────────────────────────
--  4. APPOINTMENTS
-- ─────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS appointments (
  id              INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  patient_id      INT UNSIGNED        NOT NULL,
  doctor_name     VARCHAR(120),
  clinic_id       VARCHAR(20),
  appointment_date DATE               NOT NULL,
  appointment_time TIME               NOT NULL,
  reason          TEXT,
  status          ENUM('scheduled','completed','cancelled','no_show') NOT NULL DEFAULT 'scheduled',
  notes           TEXT,
  created_at      DATETIME            NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at      DATETIME            NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (patient_id) REFERENCES users(id) ON DELETE CASCADE
);

-- ─────────────────────────────────────────────
--  5. VACCINATION RECORDS
-- ─────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS vaccination_records (
  id              INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  patient_id      INT UNSIGNED        NOT NULL,
  vaccine_name    VARCHAR(100)        NOT NULL,
  dose_number     TINYINT UNSIGNED    NOT NULL DEFAULT 1,
  date_given      DATE               NOT NULL,
  given_at        VARCHAR(200),
  administered_by VARCHAR(120),
  next_due_date   DATE,
  lot_number      VARCHAR(50),
  notes           TEXT,
  created_at      DATETIME            NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (patient_id) REFERENCES users(id) ON DELETE CASCADE
);

-- ─────────────────────────────────────────────
--  6. CLINICS / HEALTH CENTERS
-- ─────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS clinics (
  id              VARCHAR(20)         PRIMARY KEY,
  name            VARCHAR(200)        NOT NULL,
  district        VARCHAR(100),
  type            VARCHAR(60),
  contact         VARCHAR(20),
  emergency_number VARCHAR(20),
  distance        VARCHAR(30),
  facilities      JSON,
  timing          VARCHAR(100),
  latitude        DECIMAL(9,6),
  longitude       DECIMAL(9,6),
  active          TINYINT(1)          NOT NULL DEFAULT 1,
  created_at      DATETIME            NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at      DATETIME            NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- ─────────────────────────────────────────────
--  7. OUTBREAK ALERTS
-- ─────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS outbreak_alerts (
  id              VARCHAR(20)         PRIMARY KEY,
  disease         VARCHAR(120)        NOT NULL,
  state_region    VARCHAR(150),
  risk_level      ENUM('LOW','MEDIUM','HIGH','CRITICAL') NOT NULL DEFAULT 'MEDIUM',
  symptoms        JSON,
  advisory        TEXT,
  source          VARCHAR(200),
  active          TINYINT(1)          NOT NULL DEFAULT 1,
  created_at      DATETIME            NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at      DATETIME            NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- ─────────────────────────────────────────────
--  SEED DATA — clinics
-- ─────────────────────────────────────────────
INSERT IGNORE INTO clinics (id, name, district, type, contact, emergency_number, distance, facilities, timing) VALUES
('phc-101','Primary Health Centre (PHC) Rampur','Rampur Sub-division','PHC','+91 98765 43210','108 (Ambulance)','3.2 km away','["24/7 Maternity","Free ORS & Basic Drugs","Immunization Day (Wednesdays)","Doctor on Duty"]','8:00 AM - 4:00 PM (24/7 Emergency)'),
('phc-102','Community Health Centre (CHC) Sundarnagar','Central District','CHC (30-Bed Hospital)','+91 98123 45678','104 (Health Helpline)','8.5 km away','["X-Ray & Blood Lab","Pediatrician Available","Snakebite Anti-venom","In-patient Beds"]','24 Hours Open');

-- ─────────────────────────────────────────────
--  SEED DATA — outbreak alerts
-- ─────────────────────────────────────────────
INSERT IGNORE INTO outbreak_alerts (id, disease, state_region, risk_level, symptoms, advisory, source) VALUES
('alert-01','Dengue & Chikungunya Surge','North & East Districts (Urban & Peri-urban)','HIGH','["High Fever (103°F+)","Severe Joint/Muscle Pain","Pain Behind Eyes","Skin Rash"]','Clear standing water in water coolers, flower pots every 3 days. Use mosquito nets.','Integrated Disease Surveillance Programme (IDSP)'),
('alert-02','Acute Diarrheal Disease (Waterborne)','Flood-affected rural blocks','HIGH','["Watery Stools","Vomiting","Dehydration","Stomach Cramps"]','Boil drinking water for at least 10 minutes. Administer ORS immediately upon onset.','National Center for Disease Control (NCDC)'),
('alert-03','Seasonal Influenza (H3N2 / H1N1)','Widespread across central regions','MEDIUM','["Persistent Cough","Sore Throat","Body Ache","Low Grade Fever"]','Wear face masks in crowded areas. Wash hands frequently with soap.','Ministry of Health & Family Welfare');
