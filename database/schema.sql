CREATE DATABASE IF NOT EXISTS hse_jfc2
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE hse_jfc2;

-- =====================================================
-- SITES INDUSTRIELS
-- =====================================================

CREATE TABLE IF NOT EXISTS sites (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  code VARCHAR(30) NOT NULL UNIQUE,
  name VARCHAR(150) NOT NULL,
  location VARCHAR(150) NOT NULL,
  description TEXT NULL,
  is_active TINYINT(1) NOT NULL DEFAULT 1,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
    ON UPDATE CURRENT_TIMESTAMP
) ENGINE = InnoDB;

-- =====================================================
-- RÔLES ET PERMISSIONS
-- =====================================================

CREATE TABLE IF NOT EXISTS roles (
  id SMALLINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  code VARCHAR(50) NOT NULL UNIQUE,
  name VARCHAR(100) NOT NULL,
  description VARCHAR(500) NULL,
  is_system TINYINT(1) NOT NULL DEFAULT 0,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
    ON UPDATE CURRENT_TIMESTAMP
) ENGINE = InnoDB;

CREATE TABLE IF NOT EXISTS permissions (
  id SMALLINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  code VARCHAR(100) NOT NULL UNIQUE,
  module VARCHAR(50) NOT NULL,
  description VARCHAR(255) NOT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,

  INDEX idx_permissions_module (module)
) ENGINE = InnoDB;

-- =====================================================
-- UTILISATEURS
-- =====================================================

CREATE TABLE IF NOT EXISTS users (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  employee_number VARCHAR(50) NULL UNIQUE,
  first_name VARCHAR(100) NOT NULL,
  last_name VARCHAR(100) NOT NULL,
  email VARCHAR(190) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  phone VARCHAR(30) NULL,
  job_title VARCHAR(120) NULL,
  department VARCHAR(120) NULL,
  role_id SMALLINT UNSIGNED NOT NULL,
  site_id BIGINT UNSIGNED NULL,
  is_active TINYINT(1) NOT NULL DEFAULT 1,
  failed_login_attempts SMALLINT UNSIGNED NOT NULL DEFAULT 0,
  locked_until DATETIME NULL,
  last_login_at DATETIME NULL,
  password_changed_at DATETIME NULL,
  created_by BIGINT UNSIGNED NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
    ON UPDATE CURRENT_TIMESTAMP,

  INDEX idx_users_role (role_id),
  INDEX idx_users_site (site_id),
  INDEX idx_users_active (is_active),

  CONSTRAINT fk_users_role
    FOREIGN KEY (role_id)
    REFERENCES roles (id),

  CONSTRAINT fk_users_site
    FOREIGN KEY (site_id)
    REFERENCES sites (id)
    ON DELETE SET NULL,

  CONSTRAINT fk_users_created_by
    FOREIGN KEY (created_by)
    REFERENCES users (id)
    ON DELETE SET NULL
) ENGINE = InnoDB;

CREATE TABLE IF NOT EXISTS role_permissions (
  role_id SMALLINT UNSIGNED NOT NULL,
  permission_id SMALLINT UNSIGNED NOT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,

  PRIMARY KEY (role_id, permission_id),

  CONSTRAINT fk_role_permissions_role
    FOREIGN KEY (role_id)
    REFERENCES roles (id)
    ON DELETE CASCADE,

  CONSTRAINT fk_role_permissions_permission
    FOREIGN KEY (permission_id)
    REFERENCES permissions (id)
    ON DELETE CASCADE
) ENGINE = InnoDB;

-- =====================================================
-- JETONS DE CONNEXION JWT
-- =====================================================

CREATE TABLE IF NOT EXISTS refresh_tokens (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  user_id BIGINT UNSIGNED NOT NULL,
  token_hash CHAR(64) NOT NULL UNIQUE,
  expires_at DATETIME NOT NULL,
  revoked_at DATETIME NULL,
  created_ip VARCHAR(45) NULL,
  user_agent VARCHAR(500) NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,

  INDEX idx_refresh_tokens_user (user_id),
  INDEX idx_refresh_tokens_expiry (expires_at),

  CONSTRAINT fk_refresh_tokens_user
    FOREIGN KEY (user_id)
    REFERENCES users (id)
    ON DELETE CASCADE
) ENGINE = InnoDB;

-- =====================================================
-- DONNÉES INITIALES
-- =====================================================

INSERT IGNORE INTO sites (
  code,
  name,
  location,
  description
) VALUES (
  'JFC2',
  'Jorf Fertilizers Company 2',
  'Jorf Lasfar',
  'Site industriel d’accueil du projet HSE'
);

INSERT IGNORE INTO roles (
  code,
  name,
  description,
  is_system
) VALUES
  (
    'ADMIN',
    'Administrateur',
    'Administration complète de la plateforme',
    1
  ),
  (
    'HSE_MANAGER',
    'Responsable HSE',
    'Pilotage des activités et indicateurs HSE',
    1
  ),
  (
    'INSPECTOR',
    'Inspecteur',
    'Réalisation des inspections terrain',
    1
  ),
  (
    'AUDITOR',
    'Auditeur',
    'Consultation et contrôle des données HSE',
    1
  );

  -- =====================================================
-- CATÉGORIES DE CHECKLISTS
-- =====================================================

CREATE TABLE IF NOT EXISTS checklist_categories (
  id SMALLINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  code VARCHAR(50) NOT NULL UNIQUE,
  name VARCHAR(120) NOT NULL,
  description VARCHAR(500) NULL,
  is_active TINYINT(1) NOT NULL DEFAULT 1,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
    ON UPDATE CURRENT_TIMESTAMP
) ENGINE = InnoDB;

-- =====================================================
-- CHECKLISTS HSE
-- =====================================================

CREATE TABLE IF NOT EXISTS checklists (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  reference VARCHAR(50) NOT NULL UNIQUE,
  title VARCHAR(200) NOT NULL,
  description TEXT NULL,
  category_id SMALLINT UNSIGNED NOT NULL,
  version_number SMALLINT UNSIGNED NOT NULL DEFAULT 1,
  status ENUM(
    'DRAFT',
    'PUBLISHED',
    'ARCHIVED'
  ) NOT NULL DEFAULT 'DRAFT',
  estimated_duration_minutes SMALLINT UNSIGNED NULL,
  created_by BIGINT UNSIGNED NOT NULL,
  approved_by BIGINT UNSIGNED NULL,
  published_at DATETIME NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
    ON UPDATE CURRENT_TIMESTAMP,

  INDEX idx_checklists_category (category_id),
  INDEX idx_checklists_status (status),
  INDEX idx_checklists_created_by (created_by),

  CONSTRAINT fk_checklists_category
    FOREIGN KEY (category_id)
    REFERENCES checklist_categories (id),

  CONSTRAINT fk_checklists_created_by
    FOREIGN KEY (created_by)
    REFERENCES users (id),

  CONSTRAINT fk_checklists_approved_by
    FOREIGN KEY (approved_by)
    REFERENCES users (id)
    ON DELETE SET NULL
) ENGINE = InnoDB;

CREATE TABLE IF NOT EXISTS checklist_questions (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  checklist_id BIGINT UNSIGNED NOT NULL,
  section_name VARCHAR(150) NULL,
  question_text TEXT NOT NULL,
  help_text TEXT NULL,
  response_type ENUM(
    'YES_NO',
    'TEXT',
    'NUMBER',
    'SINGLE_CHOICE',
    'MULTIPLE_CHOICE'
  ) NOT NULL,
  is_required TINYINT(1) NOT NULL DEFAULT 1,
  is_critical TINYINT(1) NOT NULL DEFAULT 0,
  expected_value VARCHAR(255) NULL,
  weight DECIMAL(5, 2) NOT NULL DEFAULT 1.00,
  sort_order SMALLINT UNSIGNED NOT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
    ON UPDATE CURRENT_TIMESTAMP,

  UNIQUE KEY uq_checklist_question_order (
    checklist_id,
    sort_order
  ),

  INDEX idx_questions_checklist (checklist_id),

  CONSTRAINT fk_questions_checklist
    FOREIGN KEY (checklist_id)
    REFERENCES checklists (id)
    ON DELETE CASCADE
) ENGINE = InnoDB;

CREATE TABLE IF NOT EXISTS question_options (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  question_id BIGINT UNSIGNED NOT NULL,
  label VARCHAR(150) NOT NULL,
  option_value VARCHAR(100) NOT NULL,
  is_compliant TINYINT(1) NULL,
  sort_order SMALLINT UNSIGNED NOT NULL DEFAULT 1,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,

  UNIQUE KEY uq_question_option_value (
    question_id,
    option_value
  ),

  INDEX idx_question_options_question (question_id),

  CONSTRAINT fk_question_options_question
    FOREIGN KEY (question_id)
    REFERENCES checklist_questions (id)
    ON DELETE CASCADE
) ENGINE = InnoDB;

-- =====================================================
-- INSPECTIONS
-- =====================================================

CREATE TABLE IF NOT EXISTS inspections (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  reference VARCHAR(50) NOT NULL UNIQUE,
  title VARCHAR(200) NOT NULL,
  description TEXT NULL,
  checklist_id BIGINT UNSIGNED NOT NULL,
  site_id BIGINT UNSIGNED NOT NULL,
  area VARCHAR(150) NULL,
  scheduled_at DATETIME NOT NULL,
  started_at DATETIME NULL,
  completed_at DATETIME NULL,
  status ENUM(
    'PLANNED',
    'IN_PROGRESS',
    'COMPLETED',
    'CANCELLED'
  ) NOT NULL DEFAULT 'PLANNED',
  inspector_id BIGINT UNSIGNED NOT NULL,
  planned_by BIGINT UNSIGNED NOT NULL,
  compliance_score DECIMAL(5, 2) NULL,
  general_observation TEXT NULL,
  signature_name VARCHAR(200) NULL,
  signature_path VARCHAR(500) NULL,
  signed_at DATETIME NULL,
  cancellation_reason VARCHAR(500) NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
    ON UPDATE CURRENT_TIMESTAMP,

  INDEX idx_inspections_checklist (checklist_id),
  INDEX idx_inspections_site_status (site_id, status),
  INDEX idx_inspections_inspector_status (
    inspector_id,
    status
  ),
  INDEX idx_inspections_scheduled_at (scheduled_at),

  CONSTRAINT fk_inspections_checklist
    FOREIGN KEY (checklist_id)
    REFERENCES checklists (id),

  CONSTRAINT fk_inspections_site
    FOREIGN KEY (site_id)
    REFERENCES sites (id),

  CONSTRAINT fk_inspections_inspector
    FOREIGN KEY (inspector_id)
    REFERENCES users (id),

  CONSTRAINT fk_inspections_planned_by
    FOREIGN KEY (planned_by)
    REFERENCES users (id)
) ENGINE = InnoDB;

CREATE TABLE IF NOT EXISTS inspection_answers (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  inspection_id BIGINT UNSIGNED NOT NULL,
  question_id BIGINT UNSIGNED NOT NULL,
  response_boolean TINYINT(1) NULL,
  response_text TEXT NULL,
  response_number DECIMAL(18, 4) NULL,
  selected_option_id BIGINT UNSIGNED NULL,
  is_compliant TINYINT(1) NULL,
  comment TEXT NULL,
  answered_by BIGINT UNSIGNED NULL,
  answered_at DATETIME NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
    ON UPDATE CURRENT_TIMESTAMP,

  UNIQUE KEY uq_inspection_question (
    inspection_id,
    question_id
  ),

  INDEX idx_answers_inspection (inspection_id),
  INDEX idx_answers_question (question_id),

  CONSTRAINT fk_answers_inspection
    FOREIGN KEY (inspection_id)
    REFERENCES inspections (id)
    ON DELETE CASCADE,

  CONSTRAINT fk_answers_question
    FOREIGN KEY (question_id)
    REFERENCES checklist_questions (id),

  CONSTRAINT fk_answers_selected_option
    FOREIGN KEY (selected_option_id)
    REFERENCES question_options (id)
    ON DELETE SET NULL,

  CONSTRAINT fk_answers_answered_by
    FOREIGN KEY (answered_by)
    REFERENCES users (id)
    ON DELETE SET NULL
) ENGINE = InnoDB;

CREATE TABLE IF NOT EXISTS inspection_answer_options (
  answer_id BIGINT UNSIGNED NOT NULL,
  option_id BIGINT UNSIGNED NOT NULL,

  PRIMARY KEY (answer_id, option_id),

  CONSTRAINT fk_answer_options_answer
    FOREIGN KEY (answer_id)
    REFERENCES inspection_answers (id)
    ON DELETE CASCADE,

  CONSTRAINT fk_answer_options_option
    FOREIGN KEY (option_id)
    REFERENCES question_options (id)
    ON DELETE CASCADE
) ENGINE = InnoDB;

-- =====================================================
-- CATÉGORIES INITIALES
-- =====================================================

INSERT IGNORE INTO checklist_categories (
  code,
  name,
  description
) VALUES
  (
    'SAFETY',
    'Sécurité industrielle',
    'Contrôles liés à la sécurité des installations'
  ),
  (
    'ENVIRONMENT',
    'Environnement',
    'Contrôles environnementaux et gestion des rejets'
  ),
  (
    'EQUIPMENT',
    'Équipements',
    'Contrôles des équipements et machines'
  ),
  (
    'ELECTRICAL',
    'Sécurité électrique',
    'Contrôles des installations électriques'
  );

  -- =====================================================
-- INCIDENTS HSE
-- =====================================================

CREATE TABLE IF NOT EXISTS incidents (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  reference VARCHAR(50) NOT NULL UNIQUE,
  title VARCHAR(200) NOT NULL,
  description TEXT NOT NULL,
  incident_type ENUM(
    'ACCIDENT',
    'NEAR_MISS',
    'HAZARD',
    'ENVIRONMENTAL',
    'OTHER'
  ) NOT NULL,
  severity TINYINT UNSIGNED NOT NULL,
  probability TINYINT UNSIGNED NOT NULL,
  risk_score TINYINT UNSIGNED NOT NULL,
  risk_level ENUM(
    'LOW',
    'MODERATE',
    'HIGH',
    'CRITICAL'
  ) NOT NULL,
  site_id BIGINT UNSIGNED NOT NULL,
  area VARCHAR(150) NULL,
  occurred_at DATETIME NOT NULL,
  reported_by BIGINT UNSIGNED NOT NULL,
  assigned_to BIGINT UNSIGNED NULL,
  status ENUM(
    'REPORTED',
    'UNDER_INVESTIGATION',
    'ACTION_REQUIRED',
    'RESOLVED',
    'CLOSED'
  ) NOT NULL DEFAULT 'REPORTED',
  immediate_actions TEXT NULL,
  root_cause TEXT NULL,
  resolved_at DATETIME NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
    ON UPDATE CURRENT_TIMESTAMP,

  INDEX idx_incidents_site_status (site_id, status),
  INDEX idx_incidents_risk (risk_level),
  INDEX idx_incidents_reported_by (reported_by),
  INDEX idx_incidents_occurred_at (occurred_at),

  CONSTRAINT chk_incidents_severity
    CHECK (severity BETWEEN 1 AND 5),

  CONSTRAINT chk_incidents_probability
    CHECK (probability BETWEEN 1 AND 5),

  CONSTRAINT chk_incidents_risk_score
    CHECK (risk_score BETWEEN 1 AND 25),

  CONSTRAINT fk_incidents_site
    FOREIGN KEY (site_id)
    REFERENCES sites (id),

  CONSTRAINT fk_incidents_reported_by
    FOREIGN KEY (reported_by)
    REFERENCES users (id),

  CONSTRAINT fk_incidents_assigned_to
    FOREIGN KEY (assigned_to)
    REFERENCES users (id)
    ON DELETE SET NULL
) ENGINE = InnoDB;

-- =====================================================
-- NON-CONFORMITÉS
-- =====================================================

CREATE TABLE IF NOT EXISTS non_conformities (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  reference VARCHAR(50) NOT NULL UNIQUE,
  inspection_id BIGINT UNSIGNED NULL,
  incident_id BIGINT UNSIGNED NULL,
  site_id BIGINT UNSIGNED NOT NULL,
  title VARCHAR(200) NOT NULL,
  description TEXT NOT NULL,
  requirement_reference VARCHAR(200) NULL,
  severity ENUM(
    'MINOR',
    'MAJOR',
    'CRITICAL'
  ) NOT NULL,
  risk_level ENUM(
    'LOW',
    'MODERATE',
    'HIGH',
    'CRITICAL'
  ) NOT NULL,
  area VARCHAR(150) NULL,
  detected_by BIGINT UNSIGNED NOT NULL,
  assigned_to BIGINT UNSIGNED NULL,
  due_date DATE NULL,
  status ENUM(
    'OPEN',
    'IN_PROGRESS',
    'PENDING_VERIFICATION',
    'CLOSED',
    'CANCELLED'
  ) NOT NULL DEFAULT 'OPEN',
  root_cause TEXT NULL,
  closure_comment TEXT NULL,
  closed_by BIGINT UNSIGNED NULL,
  closed_at DATETIME NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
    ON UPDATE CURRENT_TIMESTAMP,

  INDEX idx_nc_inspection (inspection_id),
  INDEX idx_nc_incident (incident_id),
  INDEX idx_nc_site_status (site_id, status),
  INDEX idx_nc_assigned_status (assigned_to, status),
  INDEX idx_nc_due_date (due_date),

  CONSTRAINT fk_nc_inspection
    FOREIGN KEY (inspection_id)
    REFERENCES inspections (id)
    ON DELETE SET NULL,

  CONSTRAINT fk_nc_incident
    FOREIGN KEY (incident_id)
    REFERENCES incidents (id)
    ON DELETE SET NULL,

  CONSTRAINT fk_nc_site
    FOREIGN KEY (site_id)
    REFERENCES sites (id),

  CONSTRAINT fk_nc_detected_by
    FOREIGN KEY (detected_by)
    REFERENCES users (id),

  CONSTRAINT fk_nc_assigned_to
    FOREIGN KEY (assigned_to)
    REFERENCES users (id)
    ON DELETE SET NULL,

  CONSTRAINT fk_nc_closed_by
    FOREIGN KEY (closed_by)
    REFERENCES users (id)
    ON DELETE SET NULL
) ENGINE = InnoDB;

-- =====================================================
-- ACTIONS CORRECTIVES
-- =====================================================

CREATE TABLE IF NOT EXISTS corrective_actions (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  reference VARCHAR(50) NOT NULL UNIQUE,
  non_conformity_id BIGINT UNSIGNED NOT NULL,
  title VARCHAR(200) NOT NULL,
  description TEXT NOT NULL,
  priority ENUM(
    'LOW',
    'MEDIUM',
    'HIGH',
    'CRITICAL'
  ) NOT NULL DEFAULT 'MEDIUM',
  responsible_id BIGINT UNSIGNED NOT NULL,
  due_date DATE NOT NULL,
  status ENUM(
    'PLANNED',
    'IN_PROGRESS',
    'PENDING_VERIFICATION',
    'COMPLETED',
    'CANCELLED'
  ) NOT NULL DEFAULT 'PLANNED',
  progress_percent TINYINT UNSIGNED NOT NULL DEFAULT 0,
  completion_notes TEXT NULL,
  completed_at DATETIME NULL,
  verified_by BIGINT UNSIGNED NULL,
  verified_at DATETIME NULL,
  created_by BIGINT UNSIGNED NOT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
    ON UPDATE CURRENT_TIMESTAMP,

  INDEX idx_actions_nc (non_conformity_id),
  INDEX idx_actions_responsible_status (
    responsible_id,
    status
  ),
  INDEX idx_actions_due_date (due_date),

  CONSTRAINT chk_actions_progress
    CHECK (progress_percent BETWEEN 0 AND 100),

  CONSTRAINT fk_actions_nc
    FOREIGN KEY (non_conformity_id)
    REFERENCES non_conformities (id),

  CONSTRAINT fk_actions_responsible
    FOREIGN KEY (responsible_id)
    REFERENCES users (id),

  CONSTRAINT fk_actions_verified_by
    FOREIGN KEY (verified_by)
    REFERENCES users (id)
    ON DELETE SET NULL,

  CONSTRAINT fk_actions_created_by
    FOREIGN KEY (created_by)
    REFERENCES users (id)
) ENGINE = InnoDB;

-- =====================================================
-- PREUVES ET PIÈCES JOINTES
-- =====================================================

CREATE TABLE IF NOT EXISTS evidence_files (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  inspection_id BIGINT UNSIGNED NULL,
  inspection_answer_id BIGINT UNSIGNED NULL,
  incident_id BIGINT UNSIGNED NULL,
  non_conformity_id BIGINT UNSIGNED NULL,
  corrective_action_id BIGINT UNSIGNED NULL,
  original_name VARCHAR(255) NOT NULL,
  stored_name VARCHAR(255) NOT NULL UNIQUE,
  file_path VARCHAR(500) NOT NULL,
  mime_type VARCHAR(100) NOT NULL,
  file_size_bytes BIGINT UNSIGNED NOT NULL,
  description VARCHAR(500) NULL,
  uploaded_by BIGINT UNSIGNED NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,

  INDEX idx_evidence_inspection (inspection_id),
  INDEX idx_evidence_answer (inspection_answer_id),
  INDEX idx_evidence_incident (incident_id),
  INDEX idx_evidence_nc (non_conformity_id),
  INDEX idx_evidence_action (corrective_action_id),

  CONSTRAINT chk_evidence_single_parent
    CHECK (
      (inspection_id IS NOT NULL) +
      (inspection_answer_id IS NOT NULL) +
      (incident_id IS NOT NULL) +
      (non_conformity_id IS NOT NULL) +
      (corrective_action_id IS NOT NULL) = 1
    ),

  CONSTRAINT fk_evidence_inspection
    FOREIGN KEY (inspection_id)
    REFERENCES inspections (id)
    ON DELETE CASCADE,

  CONSTRAINT fk_evidence_answer
    FOREIGN KEY (inspection_answer_id)
    REFERENCES inspection_answers (id)
    ON DELETE CASCADE,

  CONSTRAINT fk_evidence_incident
    FOREIGN KEY (incident_id)
    REFERENCES incidents (id)
    ON DELETE CASCADE,

  CONSTRAINT fk_evidence_nc
    FOREIGN KEY (non_conformity_id)
    REFERENCES non_conformities (id)
    ON DELETE CASCADE,

  CONSTRAINT fk_evidence_action
    FOREIGN KEY (corrective_action_id)
    REFERENCES corrective_actions (id)
    ON DELETE CASCADE,

  CONSTRAINT fk_evidence_uploaded_by
    FOREIGN KEY (uploaded_by)
    REFERENCES users (id)
    ON DELETE SET NULL
) ENGINE = InnoDB;

-- =====================================================
-- NOTIFICATIONS
-- =====================================================

CREATE TABLE IF NOT EXISTS notifications (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  user_id BIGINT UNSIGNED NOT NULL,
  notification_type ENUM(
    'INFO',
    'INSPECTION',
    'INCIDENT',
    'NON_CONFORMITY',
    'ACTION_DUE',
    'SYSTEM'
  ) NOT NULL,
  title VARCHAR(200) NOT NULL,
  message TEXT NOT NULL,
  related_entity_type VARCHAR(50) NULL,
  related_entity_id BIGINT UNSIGNED NULL,
  is_read TINYINT(1) NOT NULL DEFAULT 0,
  read_at DATETIME NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,

  INDEX idx_notifications_user_read (
    user_id,
    is_read
  ),
  INDEX idx_notifications_created_at (created_at),

  CONSTRAINT fk_notifications_user
    FOREIGN KEY (user_id)
    REFERENCES users (id)
    ON DELETE CASCADE
) ENGINE = InnoDB;

-- =====================================================
-- RAPPORTS GÉNÉRÉS
-- =====================================================

CREATE TABLE IF NOT EXISTS generated_reports (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  reference VARCHAR(50) NOT NULL UNIQUE,
  report_type ENUM(
    'INSPECTION',
    'INCIDENT',
    'NON_CONFORMITY',
    'DASHBOARD',
    'AUDIT'
  ) NOT NULL,
  file_format ENUM(
    'PDF',
    'CSV',
    'XLSX'
  ) NOT NULL,
  parameters_json JSON NULL,
  file_path VARCHAR(500) NOT NULL,
  generated_by BIGINT UNSIGNED NULL,
  generated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,

  INDEX idx_reports_type (report_type),
  INDEX idx_reports_generated_at (generated_at),

  CONSTRAINT fk_reports_generated_by
    FOREIGN KEY (generated_by)
    REFERENCES users (id)
    ON DELETE SET NULL
) ENGINE = InnoDB;

-- =====================================================
-- JOURNAL D’AUDIT
-- =====================================================

CREATE TABLE IF NOT EXISTS audit_logs (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  user_id BIGINT UNSIGNED NULL,
  action_code VARCHAR(100) NOT NULL,
  entity_type VARCHAR(50) NOT NULL,
  entity_id BIGINT UNSIGNED NULL,
  description VARCHAR(500) NULL,
  old_values JSON NULL,
  new_values JSON NULL,
  ip_address VARCHAR(45) NULL,
  user_agent VARCHAR(500) NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,

  INDEX idx_audit_user (user_id),
  INDEX idx_audit_entity (
    entity_type,
    entity_id
  ),
  INDEX idx_audit_created_at (created_at),

  CONSTRAINT fk_audit_user
    FOREIGN KEY (user_id)
    REFERENCES users (id)
    ON DELETE SET NULL
) ENGINE = InnoDB;