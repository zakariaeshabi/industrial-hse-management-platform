USE hse_jfc2;

-- =====================================================
-- MODULE PARAMÈTRES
-- HSE-JFC2
-- =====================================================


-- =====================================================
-- ZONES DE TRAVAIL
-- =====================================================

CREATE TABLE IF NOT EXISTS work_zones (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,

  site_id BIGINT UNSIGNED NOT NULL,

  code VARCHAR(50) NOT NULL,

  name VARCHAR(150) NOT NULL,

  description VARCHAR(500) NULL,

  is_active TINYINT(1) NOT NULL DEFAULT 1,

  created_at DATETIME NOT NULL
    DEFAULT CURRENT_TIMESTAMP,

  updated_at DATETIME NOT NULL
    DEFAULT CURRENT_TIMESTAMP
    ON UPDATE CURRENT_TIMESTAMP,

  UNIQUE KEY uq_work_zones_site_code (
    site_id,
    code
  ),

  INDEX idx_work_zones_site_active (
    site_id,
    is_active
  ),

  CONSTRAINT fk_work_zones_site
    FOREIGN KEY (site_id)
    REFERENCES sites (id)
    ON DELETE CASCADE
) ENGINE = InnoDB;


-- =====================================================
-- PARAMÈTRES GÉNÉRAUX
-- =====================================================

CREATE TABLE IF NOT EXISTS app_settings (
  setting_key VARCHAR(100) PRIMARY KEY,

  setting_value TEXT NOT NULL,

  value_type ENUM(
    'STRING',
    'NUMBER',
    'BOOLEAN'
  ) NOT NULL DEFAULT 'STRING',

  label VARCHAR(150) NOT NULL,

  description VARCHAR(500) NULL,

  updated_at DATETIME NOT NULL
    DEFAULT CURRENT_TIMESTAMP
    ON UPDATE CURRENT_TIMESTAMP
) ENGINE = InnoDB;


-- =====================================================
-- ZONES DE TRAVAIL PAR DÉFAUT
-- =====================================================

INSERT IGNORE INTO work_zones (
  site_id,
  code,
  name,
  description
)
SELECT
  id,
  'PRODUCTION',
  'Zone de production',
  'Installations et unités de production du site'
FROM sites
WHERE code = 'JFC2';


INSERT IGNORE INTO work_zones (
  site_id,
  code,
  name,
  description
)
SELECT
  id,
  'MAINTENANCE',
  'Ateliers de maintenance',
  'Zones dédiées aux interventions et opérations de maintenance'
FROM sites
WHERE code = 'JFC2';


INSERT IGNORE INTO work_zones (
  site_id,
  code,
  name,
  description
)
SELECT
  id,
  'STORAGE',
  'Magasins et stockage',
  'Zones de stockage, magasins et circulation associée'
FROM sites
WHERE code = 'JFC2';


-- =====================================================
-- PARAMÈTRES GÉNÉRAUX PAR DÉFAUT
-- =====================================================

INSERT IGNORE INTO app_settings (
  setting_key,
  setting_value,
  value_type,
  label,
  description
)
VALUES

(
  'application_name',
  'JFC2 HSE',
  'STRING',
  'Nom de l’application',
  'Nom affiché pour la plateforme HSE'
),

(
  'organization_name',
  'OCP Group',
  'STRING',
  'Organisation',
  'Organisation porteuse de la plateforme'
),

(
  'default_language',
  'fr',
  'STRING',
  'Langue par défaut',
  'Langue principale de l’interface'
),

(
  'timezone',
  'Africa/Casablanca',
  'STRING',
  'Fuseau horaire',
  'Fuseau utilisé pour les dates et heures'
),

(
  'date_format',
  'DD/MM/YYYY',
  'STRING',
  'Format de date',
  'Format d’affichage des dates'
),

(
  'default_page_size',
  '20',
  'NUMBER',
  'Nombre d’éléments par page',
  'Nombre d’éléments affichés par défaut dans les listes'
),

(
  'notifications_enabled',
  'true',
  'BOOLEAN',
  'Notifications',
  'Activation globale des notifications applicatives'
);