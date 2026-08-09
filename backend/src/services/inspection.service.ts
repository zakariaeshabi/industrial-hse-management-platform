import type { RowDataPacket } from 'mysql2'

import { databasePool } from '../config/database'
import { AppError } from '../middlewares/errorHandler'
import type { ListInspectionsQuery } from '../validators/inspection.validator'

type InspectionStatus =
  | 'PLANNED'
  | 'IN_PROGRESS'
  | 'COMPLETED'
  | 'CANCELLED'

type QueryParameter = string | number

interface UserAccessRow extends RowDataPacket {
  roleCode: string
}

interface CountRow extends RowDataPacket {
  total: number | string
}

interface InspectionListRow extends RowDataPacket {
  id: number
  reference: string
  title: string
  description: string | null
  area: string | null
  scheduledAt: Date
  startedAt: Date | null
  completedAt: Date | null
  status: InspectionStatus
  complianceScore: string | null
  checklistId: number
  checklistReference: string
  checklistTitle: string
  siteId: number
  siteCode: string
  siteName: string
  inspectorId: number
  inspectorFirstName: string
  inspectorLastName: string
  isOverdue: number
  createdAt: Date
  updatedAt: Date
}

export async function listInspections(
  filters: ListInspectionsQuery,
  currentUserId: number,
) {
  const [accessRows] =
    await databasePool.execute<UserAccessRow[]>(
      `
        SELECT
          role.code AS roleCode
        FROM users AS account
        INNER JOIN roles AS role
          ON role.id = account.role_id
        WHERE account.id = ?
          AND account.is_active = 1
        LIMIT 1
      `,
      [currentUserId],
    )

  const access = accessRows[0]

  if (!access) {
    throw new AppError(
      401,
      'Utilisateur authentifié introuvable ou désactivé.',
      'AUTHENTICATION_REQUIRED',
    )
  }

  const conditions: string[] = ['1 = 1']
  const parameters: QueryParameter[] = []

  if (access.roleCode === 'INSPECTOR') {
    conditions.push(
      'inspection.inspector_id = ?',
    )
    parameters.push(currentUserId)
  }

  if (filters.status !== 'all') {
    conditions.push('inspection.status = ?')
    parameters.push(filters.status)
  }

  if (filters.siteId) {
    conditions.push('inspection.site_id = ?')
    parameters.push(filters.siteId)
  }

  if (filters.inspectorId) {
    conditions.push(
      'inspection.inspector_id = ?',
    )
    parameters.push(filters.inspectorId)
  }

  if (filters.search) {
    const searchValue = `%${filters.search}%`

    conditions.push(`
      (
        inspection.reference LIKE ?
        OR inspection.title LIKE ?
        OR inspection.area LIKE ?
        OR checklist.reference LIKE ?
        OR CONCAT(
          inspector.first_name,
          ' ',
          inspector.last_name
        ) LIKE ?
      )
    `)

    parameters.push(
      searchValue,
      searchValue,
      searchValue,
      searchValue,
      searchValue,
    )
  }

  const whereClause = conditions.join(' AND ')

  const [countRows] =
    await databasePool.execute<CountRow[]>(
      `
        SELECT
          COUNT(*) AS total
        FROM inspections AS inspection
        INNER JOIN checklists AS checklist
          ON checklist.id = inspection.checklist_id
        INNER JOIN users AS inspector
          ON inspector.id = inspection.inspector_id
        WHERE ${whereClause}
      `,
      parameters,
    )

  const total = Number(countRows[0]?.total ?? 0)
  const totalPages =
    total === 0
      ? 0
      : Math.ceil(total / filters.limit)

  const offset =
    (filters.page - 1) * filters.limit

  const [inspectionRows] =
    await databasePool.execute<InspectionListRow[]>(
      `
        SELECT
          inspection.id,
          inspection.reference,
          inspection.title,
          inspection.description,
          inspection.area,
          inspection.scheduled_at AS scheduledAt,
          inspection.started_at AS startedAt,
          inspection.completed_at AS completedAt,
          inspection.status,
          inspection.compliance_score AS complianceScore,
          inspection.checklist_id AS checklistId,
          checklist.reference AS checklistReference,
          checklist.title AS checklistTitle,
          inspection.site_id AS siteId,
          site.code AS siteCode,
          site.name AS siteName,
          inspection.inspector_id AS inspectorId,
          inspector.first_name AS inspectorFirstName,
          inspector.last_name AS inspectorLastName,
          CASE
            WHEN inspection.status IN (
              'PLANNED',
              'IN_PROGRESS'
            )
            AND inspection.scheduled_at <
              CURRENT_TIMESTAMP
            THEN 1
            ELSE 0
          END AS isOverdue,
          inspection.created_at AS createdAt,
          inspection.updated_at AS updatedAt
        FROM inspections AS inspection
        INNER JOIN checklists AS checklist
          ON checklist.id = inspection.checklist_id
        INNER JOIN sites AS site
          ON site.id = inspection.site_id
        INNER JOIN users AS inspector
          ON inspector.id = inspection.inspector_id
        WHERE ${whereClause}
        ORDER BY
          inspection.scheduled_at DESC,
          inspection.id DESC
        LIMIT ?
        OFFSET ?
      `,
      [
        ...parameters,
        filters.limit,
        offset,
      ],
    )

  const inspections = inspectionRows.map(
    (inspection) => ({
      id: inspection.id,
      reference: inspection.reference,
      title: inspection.title,
      description: inspection.description,
      area: inspection.area,
      scheduledAt: inspection.scheduledAt,
      startedAt: inspection.startedAt,
      completedAt: inspection.completedAt,
      status: inspection.status,
      complianceScore:
        inspection.complianceScore === null
          ? null
          : Number(inspection.complianceScore),
      isOverdue: Boolean(inspection.isOverdue),
      checklist: {
        id: inspection.checklistId,
        reference: inspection.checklistReference,
        title: inspection.checklistTitle,
      },
      site: {
        id: inspection.siteId,
        code: inspection.siteCode,
        name: inspection.siteName,
      },
      inspector: {
        id: inspection.inspectorId,
        firstName: inspection.inspectorFirstName,
        lastName: inspection.inspectorLastName,
      },
      createdAt: inspection.createdAt,
      updatedAt: inspection.updatedAt,
    }),
  )

  return {
    inspections,
    pagination: {
      page: filters.page,
      limit: filters.limit,
      total,
      totalPages,
      hasPreviousPage: filters.page > 1,
      hasNextPage:
        totalPages > 0 &&
        filters.page < totalPages,
    },
  }
}