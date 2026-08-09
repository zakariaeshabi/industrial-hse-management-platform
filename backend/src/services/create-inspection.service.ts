import type {
  ResultSetHeader,
  RowDataPacket,
} from 'mysql2'

import { databasePool } from '../config/database'
import { AppError } from '../middlewares/errorHandler'
import type { CreateInspectionBody } from '../validators/inspection.validator'

interface ChecklistRow extends RowDataPacket {
  id: number
  status: 'DRAFT' | 'PUBLISHED' | 'ARCHIVED'
}

interface SiteRow extends RowDataPacket {
  id: number
  isActive: number
}

interface InspectorRow extends RowDataPacket {
  id: number
  isActive: number
  canExecuteInspection: number
}

interface InspectionRow extends RowDataPacket {
  id: number
  reference: string
  title: string
  description: string | null
  area: string | null
  scheduledAt: Date
  status:
    | 'PLANNED'
    | 'IN_PROGRESS'
    | 'COMPLETED'
    | 'CANCELLED'
  checklistId: number
  checklistReference: string
  checklistTitle: string
  siteId: number
  siteCode: string
  siteName: string
  inspectorId: number
  inspectorName: string
  plannedBy: number
  createdAt: Date
}

function isDuplicateEntry(error: unknown): boolean {
  return (
    typeof error === 'object' &&
    error !== null &&
    'code' in error &&
    error.code === 'ER_DUP_ENTRY'
  )
}

export async function createInspection(
  input: CreateInspectionBody,
  plannedBy: number,
): Promise<InspectionRow> {
  const connection = await databasePool.getConnection()

  try {
    await connection.beginTransaction()

    const [checklistRows] =
      await connection.execute<ChecklistRow[]>(
        `
          SELECT
            id,
            status
          FROM checklists
          WHERE id = ?
          LIMIT 1
          FOR UPDATE
        `,
        [input.checklistId],
      )

    const checklist = checklistRows[0]

    if (!checklist) {
      throw new AppError(
        404,
        'La checklist sélectionnée est introuvable.',
        'CHECKLIST_NOT_FOUND',
      )
    }

    if (checklist.status !== 'PUBLISHED') {
      throw new AppError(
        409,
        'Seule une checklist publiée peut être utilisée.',
        'CHECKLIST_NOT_PUBLISHED',
      )
    }

    const [siteRows] =
      await connection.execute<SiteRow[]>(
        `
          SELECT
            id,
            is_active AS isActive
          FROM sites
          WHERE id = ?
          LIMIT 1
        `,
        [input.siteId],
      )

    const site = siteRows[0]

    if (!site) {
      throw new AppError(
        404,
        'Le site sélectionné est introuvable.',
        'SITE_NOT_FOUND',
      )
    }

    if (!Boolean(site.isActive)) {
      throw new AppError(
        409,
        'Le site sélectionné est désactivé.',
        'SITE_INACTIVE',
      )
    }

    const [inspectorRows] =
      await connection.execute<InspectorRow[]>(
        `
          SELECT
            user.id,
            user.is_active AS isActive,
            EXISTS (
              SELECT 1
              FROM role_permissions AS rolePermission
              INNER JOIN permissions AS permission
                ON permission.id =
                  rolePermission.permission_id
              WHERE rolePermission.role_id = user.role_id
                AND permission.code =
                  'inspections.execute'
            ) AS canExecuteInspection
          FROM users AS user
          WHERE user.id = ?
          LIMIT 1
        `,
        [input.inspectorId],
      )

    const inspector = inspectorRows[0]

    if (!inspector) {
      throw new AppError(
        404,
        'L’inspecteur sélectionné est introuvable.',
        'INSPECTOR_NOT_FOUND',
      )
    }

    if (!Boolean(inspector.isActive)) {
      throw new AppError(
        409,
        'L’inspecteur sélectionné est désactivé.',
        'INSPECTOR_INACTIVE',
      )
    }

    if (!Boolean(inspector.canExecuteInspection)) {
      throw new AppError(
        422,
        'Cet utilisateur ne peut pas réaliser d’inspection.',
        'INVALID_INSPECTOR',
      )
    }

    const scheduledAt = new Date(input.scheduledAt)

    const [insertResult] =
      await connection.execute<ResultSetHeader>(
        `
          INSERT INTO inspections (
            reference,
            title,
            description,
            checklist_id,
            site_id,
            area,
            scheduled_at,
            status,
            inspector_id,
            planned_by
          )
          VALUES (?, ?, ?, ?, ?, ?, ?, 'PLANNED', ?, ?)
        `,
        [
          input.reference,
          input.title,
          input.description ?? null,
          input.checklistId,
          input.siteId,
          input.area ?? null,
          scheduledAt,
          input.inspectorId,
          plannedBy,
        ],
      )

    const [inspectionRows] =
      await connection.execute<InspectionRow[]>(
        `
          SELECT
            inspection.id,
            inspection.reference,
            inspection.title,
            inspection.description,
            inspection.area,
            inspection.scheduled_at AS scheduledAt,
            inspection.status,
            inspection.checklist_id AS checklistId,
            checklist.reference AS checklistReference,
            checklist.title AS checklistTitle,
            inspection.site_id AS siteId,
            site.code AS siteCode,
            site.name AS siteName,
            inspection.inspector_id AS inspectorId,
            CONCAT(
              inspector.first_name,
              ' ',
              inspector.last_name
            ) AS inspectorName,
            inspection.planned_by AS plannedBy,
            inspection.created_at AS createdAt
          FROM inspections AS inspection
          INNER JOIN checklists AS checklist
            ON checklist.id = inspection.checklist_id
          INNER JOIN sites AS site
            ON site.id = inspection.site_id
          INNER JOIN users AS inspector
            ON inspector.id = inspection.inspector_id
          WHERE inspection.id = ?
          LIMIT 1
        `,
        [insertResult.insertId],
      )

    const inspection = inspectionRows[0]

    if (!inspection) {
      throw new Error(
        'Impossible de récupérer l’inspection planifiée.',
      )
    }

    await connection.commit()

    return inspection
  } catch (error) {
    await connection.rollback()

    if (isDuplicateEntry(error)) {
      throw new AppError(
        409,
        'Cette référence d’inspection existe déjà.',
        'INSPECTION_REFERENCE_EXISTS',
      )
    }

    throw error
  } finally {
    connection.release()
  }
}