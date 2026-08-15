import type {
  ResultSetHeader,
  RowDataPacket,
} from 'mysql2'

import { databasePool } from '../config/database'
import { AppError } from '../middlewares/errorHandler'
import type {
  ChecklistCategorySettingsBody,
  UpdateGeneralSettingsBody,
  UpdateSiteSettingsBody,
  WorkZoneBody,
} from '../validators/settings.validator'

interface UserSiteRow extends RowDataPacket {
  siteId: number | null
}

interface SiteRow extends RowDataPacket {
  id: number
  code: string
  name: string
  location: string
  description: string | null
  isActive: number
  updatedAt: Date | string
}

interface WorkZoneRow extends RowDataPacket {
  id: number
  code: string
  name: string
  description: string | null
  isActive: number
  updatedAt: Date | string
}

interface CategoryRow extends RowDataPacket {
  id: number
  code: string
  name: string
  description: string | null
  isActive: number
  updatedAt: Date | string
}

interface AppSettingRow extends RowDataPacket {
  settingKey: string
  settingValue: string
}

interface WorkZoneResult {
  id: number
  code: string
  name: string
  description: string | null
  isActive: boolean
  updatedAt: Date | string
}

interface CategoryResult {
  id: number
  code: string
  name: string
  description: string | null
  isActive: boolean
  updatedAt: Date | string
}

async function getManagedSiteId(
  userId: number,
): Promise<number> {
  const [rows] = await databasePool.execute<UserSiteRow[]>(
    `
      SELECT
        site_id AS siteId
      FROM users
      WHERE id = ?
      LIMIT 1
    `,
    [userId],
  )

  const siteId = rows[0]?.siteId

  if (!siteId) {
    throw new AppError(
      400,
      'Aucun site n\u2019est associé à votre compte.',
      'SETTINGS_SITE_REQUIRED',
    )
  }

  return siteId
}

async function getSite(siteId: number) {
  const [rows] = await databasePool.execute<SiteRow[]>(
    `
      SELECT
        id,
        code,
        name,
        location,
        description,
        is_active AS isActive,
        updated_at AS updatedAt
      FROM sites
      WHERE id = ?
      LIMIT 1
    `,
    [siteId],
  )

  const site = rows[0]

  if (!site) {
    throw new AppError(
      404,
      'Site introuvable.',
      'SITE_NOT_FOUND',
    )
  }

  return {
    ...site,
    isActive: Boolean(site.isActive),
  }
}

async function listWorkZones(
  siteId: number,
): Promise<WorkZoneResult[]> {
  const [rows] = await databasePool.execute<WorkZoneRow[]>(
    `
      SELECT
        id,
        code,
        name,
        description,
        is_active AS isActive,
        updated_at AS updatedAt
      FROM work_zones
      WHERE site_id = ?
      ORDER BY
        is_active DESC,
        name ASC
    `,
    [siteId],
  )

  return rows.map((zone) => ({
    ...zone,
    isActive: Boolean(zone.isActive),
  }))
}

async function listSettingsCategories(): Promise<CategoryResult[]> {
  const [rows] = await databasePool.execute<CategoryRow[]>(
    `
      SELECT
        id,
        code,
        name,
        description,
        is_active AS isActive,
        updated_at AS updatedAt
      FROM checklist_categories
      ORDER BY
        is_active DESC,
        name ASC
    `,
  )

  return rows.map((category) => ({
    ...category,
    isActive: Boolean(category.isActive),
  }))
}

async function getGeneralSettings() {
  const [rows] = await databasePool.execute<AppSettingRow[]>(
    `
      SELECT
        setting_key AS settingKey,
        setting_value AS settingValue
      FROM app_settings
      WHERE setting_key IN (
        'application_name',
        'organization_name',
        'default_page_size',
        'notifications_enabled',
        'dark_mode_enabled'
      )
    `,
  )

  const values = new Map(
    rows.map((setting) => [setting.settingKey, setting.settingValue]),
  )

  const pageSize = Number(values.get('default_page_size') ?? '20')

  return {
    applicationName: values.get('application_name') ?? 'JFC2 HSE',
    organizationName: values.get('organization_name') ?? 'OCP Group',
    defaultPageSize:
      Number.isFinite(pageSize) && pageSize >= 5 && pageSize <= 100
        ? pageSize
        : 20,
    notificationsEnabled:
      (values.get('notifications_enabled') ?? 'true') === 'true',
    darkModeEnabled:
      (values.get('dark_mode_enabled') ?? 'false') === 'true',
  }
}

export async function getApplicationSettings() {
  return getGeneralSettings()
}

export async function listActiveWorkZoneOptions(
  userId: number,
): Promise<WorkZoneResult[]> {
  const siteId = await getManagedSiteId(userId)
  const zones = await listWorkZones(siteId)
  return zones.filter((zone) => zone.isActive)
}

export async function getSettingsSnapshot(userId: number) {
  const siteId = await getManagedSiteId(userId)

  const [site, workZones, categories, general] = await Promise.all([
    getSite(siteId),
    listWorkZones(siteId),
    listSettingsCategories(),
    getGeneralSettings(),
  ])

  return {
    site,
    workZones,
    categories,
    general,
  }
}

export async function updateSiteSettings(
  userId: number,
  payload: UpdateSiteSettingsBody,
) {
  const siteId = await getManagedSiteId(userId)

  const [duplicateRows] = await databasePool.execute<RowDataPacket[]>(
    `
      SELECT id
      FROM sites
      WHERE code = ?
        AND id <> ?
      LIMIT 1
    `,
    [payload.code, siteId],
  )

  if (duplicateRows.length > 0) {
    throw new AppError(
      409,
      'Ce code de site est déjà utilisé.',
      'SITE_CODE_ALREADY_EXISTS',
    )
  }

  await databasePool.execute<ResultSetHeader>(
    `
      UPDATE sites
      SET
        code = ?,
        name = ?,
        location = ?,
        description = ?,
        is_active = ?
      WHERE id = ?
    `,
    [
      payload.code,
      payload.name,
      payload.location,
      payload.description?.trim() || null,
      payload.isActive ? 1 : 0,
      siteId,
    ],
  )

  return getSite(siteId)
}

export async function createWorkZone(
  userId: number,
  payload: WorkZoneBody,
) {
  const siteId = await getManagedSiteId(userId)

  const [duplicateRows] = await databasePool.execute<RowDataPacket[]>(
    `
      SELECT id
      FROM work_zones
      WHERE site_id = ?
        AND code = ?
      LIMIT 1
    `,
    [siteId, payload.code],
  )

  if (duplicateRows.length > 0) {
    throw new AppError(
      409,
      'Une zone avec ce code existe déjà.',
      'WORK_ZONE_CODE_ALREADY_EXISTS',
    )
  }

  const [result] = await databasePool.execute<ResultSetHeader>(
    `
      INSERT INTO work_zones (
        site_id,
        code,
        name,
        description,
        is_active
      )
      VALUES (?, ?, ?, ?, ?)
    `,
    [
      siteId,
      payload.code,
      payload.name,
      payload.description?.trim() || null,
      payload.isActive ? 1 : 0,
    ],
  )

  const [rows] = await databasePool.execute<WorkZoneRow[]>(
    `
      SELECT
        id,
        code,
        name,
        description,
        is_active AS isActive,
        updated_at AS updatedAt
      FROM work_zones
      WHERE id = ?
        AND site_id = ?
      LIMIT 1
    `,
    [result.insertId, siteId],
  )

  const zone = rows[0]

  if (!zone) {
    throw new AppError(
      500,
      'Impossible de récupérer la zone créée.',
      'WORK_ZONE_CREATE_FAILED',
    )
  }

  return {
    ...zone,
    isActive: Boolean(zone.isActive),
  }
}

export async function updateWorkZone(
  userId: number,
  workZoneId: number,
  payload: WorkZoneBody,
) {
  const siteId = await getManagedSiteId(userId)

  const [existingRows] = await databasePool.execute<RowDataPacket[]>(
    `
      SELECT id
      FROM work_zones
      WHERE id = ?
        AND site_id = ?
      LIMIT 1
    `,
    [workZoneId, siteId],
  )

  if (existingRows.length === 0) {
    throw new AppError(
      404,
      'Zone de travail introuvable.',
      'WORK_ZONE_NOT_FOUND',
    )
  }

  const [duplicateRows] = await databasePool.execute<RowDataPacket[]>(
    `
      SELECT id
      FROM work_zones
      WHERE site_id = ?
        AND code = ?
        AND id <> ?
      LIMIT 1
    `,
    [siteId, payload.code, workZoneId],
  )

  if (duplicateRows.length > 0) {
    throw new AppError(
      409,
      'Une zone avec ce code existe déjà.',
      'WORK_ZONE_CODE_ALREADY_EXISTS',
    )
  }

  await databasePool.execute<ResultSetHeader>(
    `
      UPDATE work_zones
      SET
        code = ?,
        name = ?,
        description = ?,
        is_active = ?
      WHERE id = ?
        AND site_id = ?
    `,
    [
      payload.code,
      payload.name,
      payload.description?.trim() || null,
      payload.isActive ? 1 : 0,
      workZoneId,
      siteId,
    ],
  )

  const zones = await listWorkZones(siteId)
  const zone = zones.find((item) => item.id === workZoneId)

  if (!zone) {
    throw new AppError(
      404,
      'Zone de travail introuvable.',
      'WORK_ZONE_NOT_FOUND',
    )
  }

  return zone
}

export async function createChecklistCategorySetting(
  payload: ChecklistCategorySettingsBody,
) {
  const [duplicateRows] = await databasePool.execute<RowDataPacket[]>(
    `
      SELECT id
      FROM checklist_categories
      WHERE code = ?
      LIMIT 1
    `,
    [payload.code],
  )

  if (duplicateRows.length > 0) {
    throw new AppError(
      409,
      'Une catégorie avec ce code existe déjà.',
      'CATEGORY_CODE_ALREADY_EXISTS',
    )
  }

  const [result] = await databasePool.execute<ResultSetHeader>(
    `
      INSERT INTO checklist_categories (
        code,
        name,
        description,
        is_active
      )
      VALUES (?, ?, ?, ?)
    `,
    [
      payload.code,
      payload.name,
      payload.description?.trim() || null,
      payload.isActive ? 1 : 0,
    ],
  )

  const [rows] = await databasePool.execute<CategoryRow[]>(
    `
      SELECT
        id,
        code,
        name,
        description,
        is_active AS isActive,
        updated_at AS updatedAt
      FROM checklist_categories
      WHERE id = ?
      LIMIT 1
    `,
    [result.insertId],
  )

  const category = rows[0]

  if (!category) {
    throw new AppError(
      500,
      'Impossible de récupérer la catégorie créée.',
      'CATEGORY_CREATE_FAILED',
    )
  }

  return {
    ...category,
    isActive: Boolean(category.isActive),
  }
}

export async function updateChecklistCategorySetting(
  categoryId: number,
  payload: ChecklistCategorySettingsBody,
) {
  const [existingRows] = await databasePool.execute<RowDataPacket[]>(
    `
      SELECT id
      FROM checklist_categories
      WHERE id = ?
      LIMIT 1
    `,
    [categoryId],
  )

  if (existingRows.length === 0) {
    throw new AppError(
      404,
      'Catégorie introuvable.',
      'CATEGORY_NOT_FOUND',
    )
  }

  const [duplicateRows] = await databasePool.execute<RowDataPacket[]>(
    `
      SELECT id
      FROM checklist_categories
      WHERE code = ?
        AND id <> ?
      LIMIT 1
    `,
    [payload.code, categoryId],
  )

  if (duplicateRows.length > 0) {
    throw new AppError(
      409,
      'Une catégorie avec ce code existe déjà.',
      'CATEGORY_CODE_ALREADY_EXISTS',
    )
  }

  await databasePool.execute<ResultSetHeader>(
    `
      UPDATE checklist_categories
      SET
        code = ?,
        name = ?,
        description = ?,
        is_active = ?
      WHERE id = ?
    `,
    [
      payload.code,
      payload.name,
      payload.description?.trim() || null,
      payload.isActive ? 1 : 0,
      categoryId,
    ],
  )

  const categories = await listSettingsCategories()
  const category = categories.find((item) => item.id === categoryId)

  if (!category) {
    throw new AppError(
      404,
      'Catégorie introuvable.',
      'CATEGORY_NOT_FOUND',
    )
  }

  return category
}

export async function updateGeneralSettings(
  payload: UpdateGeneralSettingsBody,
) {
  const updates = [
    {
      key: 'application_name',
      value: payload.applicationName,
      type: 'STRING',
      label: 'Nom de l\u2019application',
      description: 'Nom affiché pour la plateforme HSE',
    },
    {
      key: 'organization_name',
      value: payload.organizationName,
      type: 'STRING',
      label: 'Organisation',
      description: 'Organisation porteuse de la plateforme',
    },
    {
      key: 'default_page_size',
      value: String(payload.defaultPageSize),
      type: 'NUMBER',
      label: 'Nombre d\u2019éléments par page',
      description: 'Nombre d\u2019éléments affichés par défaut',
    },
    {
      key: 'notifications_enabled',
      value: String(payload.notificationsEnabled),
      type: 'BOOLEAN',
      label: 'Notifications',
      description: 'Activation globale des notifications applicatives',
    },
    {
      key: 'dark_mode_enabled',
      value: String(payload.darkModeEnabled),
      type: 'BOOLEAN',
      label: 'Mode sombre',
      description: 'Activation du thème sombre de la plateforme',
    },
  ] as const

  const connection = await databasePool.getConnection()

  try {
    await connection.beginTransaction()

    for (const setting of updates) {
      await connection.execute<ResultSetHeader>(
        `
          INSERT INTO app_settings (
            setting_key,
            setting_value,
            value_type,
            label,
            description
          )
          VALUES (?, ?, ?, ?, ?)

          ON DUPLICATE KEY UPDATE
            setting_value = VALUES(setting_value),
            value_type = VALUES(value_type),
            label = VALUES(label),
            description = VALUES(description)
        `,
        [
          setting.key,
          setting.value,
          setting.type,
          setting.label,
          setting.description,
        ],
      )
    }

    await connection.commit()
  } catch (error) {
    await connection.rollback()
    throw error
  } finally {
    connection.release()
  }

  return getGeneralSettings()
}