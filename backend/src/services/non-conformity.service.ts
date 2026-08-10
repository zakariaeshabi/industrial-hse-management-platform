import type { RowDataPacket } from 'mysql2'

import { databasePool } from '../config/database'
import { AppError } from '../middlewares/errorHandler'
import type { ListNonConformitiesQuery } from '../validators/non-conformity.validator'

type NonConformitySeverity =
  | 'MINOR'
  | 'MAJOR'
  | 'CRITICAL'

type RiskLevel =
  | 'LOW'
  | 'MODERATE'
  | 'HIGH'
  | 'CRITICAL'

type NonConformityStatus =
  | 'OPEN'
  | 'IN_PROGRESS'
  | 'PENDING_VERIFICATION'
  | 'CLOSED'
  | 'CANCELLED'

type QueryParameter = string | number

interface UserAccessRow extends RowDataPacket {
  roleCode: string
}

interface CountRow extends RowDataPacket {
  total: number | string
}

interface NonConformityListRow
  extends RowDataPacket {
  id: number
  reference: string
  title: string
  description: string
  requirementReference: string | null
  severity: NonConformitySeverity
  riskLevel: RiskLevel
  area: string | null
  dueDate: Date | null
  status: NonConformityStatus
  isOverdue: number

  inspectionId: number | null
  inspectionReference: string | null

  incidentId: number | null
  incidentReference: string | null

  siteId: number
  siteCode: string
  siteName: string

  detectedById: number
  detectedByFirstName: string
  detectedByLastName: string

  assignedToId: number | null
  assignedToFirstName: string | null
  assignedToLastName: string | null

  createdAt: Date
  updatedAt: Date
}

export async function listNonConformities(
  filters: ListNonConformitiesQuery,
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
    conditions.push(`
      (
        non_conformity.detected_by = ?
        OR non_conformity.assigned_to = ?
      )
    `)

    parameters.push(
      currentUserId,
      currentUserId,
    )
  }

  if (filters.status !== 'all') {
    conditions.push(
      'non_conformity.status = ?',
    )
    parameters.push(filters.status)
  }

  if (filters.severity !== 'all') {
    conditions.push(
      'non_conformity.severity = ?',
    )
    parameters.push(filters.severity)
  }

  if (filters.riskLevel !== 'all') {
    conditions.push(
      'non_conformity.risk_level = ?',
    )
    parameters.push(filters.riskLevel)
  }

  if (filters.siteId) {
    conditions.push(
      'non_conformity.site_id = ?',
    )
    parameters.push(filters.siteId)
  }

  if (filters.assignedToId) {
    conditions.push(
      'non_conformity.assigned_to = ?',
    )
    parameters.push(filters.assignedToId)
  }

  if (filters.overdue === 'yes') {
    conditions.push(`
      non_conformity.due_date IS NOT NULL
      AND non_conformity.due_date < CURRENT_DATE
      AND non_conformity.status NOT IN (
        'CLOSED',
        'CANCELLED'
      )
    `)
  }

  if (filters.overdue === 'no') {
    conditions.push(`
      (
        non_conformity.due_date IS NULL
        OR non_conformity.due_date >= CURRENT_DATE
        OR non_conformity.status IN (
          'CLOSED',
          'CANCELLED'
        )
      )
    `)
  }

  if (filters.search) {
    const searchValue = `%${filters.search}%`

    conditions.push(`
      (
        non_conformity.reference LIKE ?
        OR non_conformity.title LIKE ?
        OR non_conformity.description LIKE ?
        OR non_conformity.requirement_reference LIKE ?
        OR non_conformity.area LIKE ?
        OR CONCAT(
          detector.first_name,
          ' ',
          detector.last_name
        ) LIKE ?
        OR CONCAT(
          assignee.first_name,
          ' ',
          assignee.last_name
        ) LIKE ?
      )
    `)

    parameters.push(
      searchValue,
      searchValue,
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
        FROM non_conformities AS non_conformity
        INNER JOIN users AS detector
          ON detector.id =
            non_conformity.detected_by
        LEFT JOIN users AS assignee
          ON assignee.id =
            non_conformity.assigned_to
        WHERE ${whereClause}
      `,
      parameters,
    )

  const total = Number(
    countRows[0]?.total ?? 0,
  )

  const totalPages =
    total === 0
      ? 0
      : Math.ceil(total / filters.limit)

  const offset =
    (filters.page - 1) * filters.limit

  const [rows] =
    await databasePool.execute<
      NonConformityListRow[]
    >(
      `
        SELECT
          non_conformity.id,
          non_conformity.reference,
          non_conformity.title,
          non_conformity.description,
          non_conformity.requirement_reference
            AS requirementReference,
          non_conformity.severity,
          non_conformity.risk_level
            AS riskLevel,
          non_conformity.area,
          non_conformity.due_date
            AS dueDate,
          non_conformity.status,

          CASE
            WHEN non_conformity.due_date
              IS NOT NULL
            AND non_conformity.due_date
              < CURRENT_DATE
            AND non_conformity.status
              NOT IN (
                'CLOSED',
                'CANCELLED'
              )
            THEN 1
            ELSE 0
          END AS isOverdue,

          inspection.id AS inspectionId,
          inspection.reference
            AS inspectionReference,

          incident.id AS incidentId,
          incident.reference
            AS incidentReference,

          site.id AS siteId,
          site.code AS siteCode,
          site.name AS siteName,

          detector.id AS detectedById,
          detector.first_name
            AS detectedByFirstName,
          detector.last_name
            AS detectedByLastName,

          assignee.id AS assignedToId,
          assignee.first_name
            AS assignedToFirstName,
          assignee.last_name
            AS assignedToLastName,

          non_conformity.created_at
            AS createdAt,
          non_conformity.updated_at
            AS updatedAt
        FROM non_conformities AS non_conformity
        INNER JOIN sites AS site
          ON site.id =
            non_conformity.site_id
        INNER JOIN users AS detector
          ON detector.id =
            non_conformity.detected_by
        LEFT JOIN users AS assignee
          ON assignee.id =
            non_conformity.assigned_to
        LEFT JOIN inspections AS inspection
          ON inspection.id =
            non_conformity.inspection_id
        LEFT JOIN incidents AS incident
          ON incident.id =
            non_conformity.incident_id
        WHERE ${whereClause}
        ORDER BY
          isOverdue DESC,
          non_conformity.created_at DESC,
          non_conformity.id DESC
        LIMIT ?
        OFFSET ?
      `,
      [
        ...parameters,
        filters.limit,
        offset,
      ],
    )

  const nonConformities = rows.map(
    (item) => ({
      id: item.id,
      reference: item.reference,
      title: item.title,
      description: item.description,
      requirementReference:
        item.requirementReference,
      severity: item.severity,
      riskLevel: item.riskLevel,
      area: item.area,
      dueDate: item.dueDate,
      status: item.status,
      isOverdue: Boolean(item.isOverdue),

      inspection:
        item.inspectionId === null
          ? null
          : {
              id: item.inspectionId,
              reference:
                item.inspectionReference,
            },

      incident:
        item.incidentId === null
          ? null
          : {
              id: item.incidentId,
              reference:
                item.incidentReference,
            },

      site: {
        id: item.siteId,
        code: item.siteCode,
        name: item.siteName,
      },

      detectedBy: {
        id: item.detectedById,
        firstName:
          item.detectedByFirstName,
        lastName:
          item.detectedByLastName,
      },

      assignedTo:
        item.assignedToId === null
          ? null
          : {
              id: item.assignedToId,
              firstName:
                item.assignedToFirstName,
              lastName:
                item.assignedToLastName,
            },

      createdAt: item.createdAt,
      updatedAt: item.updatedAt,
    }),
  )

  return {
    nonConformities,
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