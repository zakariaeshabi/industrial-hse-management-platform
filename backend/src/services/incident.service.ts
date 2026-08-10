import type { RowDataPacket } from 'mysql2'

import { databasePool } from '../config/database'
import { AppError } from '../middlewares/errorHandler'
import type { RiskLevel } from '../utils/risk'
import type { ListIncidentsQuery } from '../validators/incident.validator'

type IncidentType =
  | 'ACCIDENT'
  | 'NEAR_MISS'
  | 'HAZARD'
  | 'ENVIRONMENTAL'
  | 'OTHER'

type IncidentStatus =
  | 'REPORTED'
  | 'UNDER_INVESTIGATION'
  | 'ACTION_REQUIRED'
  | 'RESOLVED'
  | 'CLOSED'

type QueryParameter = string | number

interface UserAccessRow extends RowDataPacket {
  roleCode: string
}

interface CountRow extends RowDataPacket {
  total: number | string
}

interface IncidentListRow extends RowDataPacket {
  id: number
  reference: string
  title: string
  description: string
  incidentType: IncidentType
  severity: number
  probability: number
  riskScore: number
  riskLevel: RiskLevel
  area: string | null
  occurredAt: Date
  status: IncidentStatus
  immediateActions: string | null

  siteId: number
  siteCode: string
  siteName: string

  reportedById: number
  reportedByFirstName: string
  reportedByLastName: string

  assignedToId: number | null
  assignedToFirstName: string | null
  assignedToLastName: string | null

  createdAt: Date
  updatedAt: Date
}

export async function listIncidents(
  filters: ListIncidentsQuery,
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
        incident.reported_by = ?
        OR incident.assigned_to = ?
      )
    `)

    parameters.push(
      currentUserId,
      currentUserId,
    )
  }

  if (filters.status !== 'all') {
    conditions.push('incident.status = ?')
    parameters.push(filters.status)
  }

  if (filters.incidentType !== 'all') {
    conditions.push(
      'incident.incident_type = ?',
    )
    parameters.push(filters.incidentType)
  }

  if (filters.riskLevel !== 'all') {
    conditions.push(
      'incident.risk_level = ?',
    )
    parameters.push(filters.riskLevel)
  }

  if (filters.siteId) {
    conditions.push('incident.site_id = ?')
    parameters.push(filters.siteId)
  }

  if (filters.assignedToId) {
    conditions.push(
      'incident.assigned_to = ?',
    )
    parameters.push(filters.assignedToId)
  }

  if (filters.search) {
    const searchValue = `%${filters.search}%`

    conditions.push(`
      (
        incident.reference LIKE ?
        OR incident.title LIKE ?
        OR incident.description LIKE ?
        OR incident.area LIKE ?
        OR CONCAT(
          reporter.first_name,
          ' ',
          reporter.last_name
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
    )
  }

  const whereClause = conditions.join(' AND ')

  const [countRows] =
    await databasePool.execute<CountRow[]>(
      `
        SELECT
          COUNT(*) AS total
        FROM incidents AS incident
        INNER JOIN users AS reporter
          ON reporter.id = incident.reported_by
        LEFT JOIN users AS assignee
          ON assignee.id = incident.assigned_to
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

  const [incidentRows] =
    await databasePool.execute<
      IncidentListRow[]
    >(
      `
        SELECT
          incident.id,
          incident.reference,
          incident.title,
          incident.description,
          incident.incident_type AS incidentType,
          incident.severity,
          incident.probability,
          incident.risk_score AS riskScore,
          incident.risk_level AS riskLevel,
          incident.area,
          incident.occurred_at AS occurredAt,
          incident.status,
          incident.immediate_actions AS immediateActions,

          site.id AS siteId,
          site.code AS siteCode,
          site.name AS siteName,

          reporter.id AS reportedById,
          reporter.first_name AS reportedByFirstName,
          reporter.last_name AS reportedByLastName,

          assignee.id AS assignedToId,
          assignee.first_name AS assignedToFirstName,
          assignee.last_name AS assignedToLastName,

          incident.created_at AS createdAt,
          incident.updated_at AS updatedAt
        FROM incidents AS incident
        INNER JOIN sites AS site
          ON site.id = incident.site_id
        INNER JOIN users AS reporter
          ON reporter.id = incident.reported_by
        LEFT JOIN users AS assignee
          ON assignee.id = incident.assigned_to
        WHERE ${whereClause}
        ORDER BY
          incident.occurred_at DESC,
          incident.id DESC
        LIMIT ?
        OFFSET ?
      `,
      [
        ...parameters,
        filters.limit,
        offset,
      ],
    )

  const incidents = incidentRows.map(
    (incident) => ({
      id: incident.id,
      reference: incident.reference,
      title: incident.title,
      description: incident.description,
      incidentType: incident.incidentType,
      severity: incident.severity,
      probability: incident.probability,
      riskScore: incident.riskScore,
      riskLevel: incident.riskLevel,
      area: incident.area,
      occurredAt: incident.occurredAt,
      status: incident.status,
      immediateActions:
        incident.immediateActions,

      site: {
        id: incident.siteId,
        code: incident.siteCode,
        name: incident.siteName,
      },

      reportedBy: {
        id: incident.reportedById,
        firstName:
          incident.reportedByFirstName,
        lastName:
          incident.reportedByLastName,
      },

      assignedTo:
        incident.assignedToId === null
          ? null
          : {
              id: incident.assignedToId,
              firstName:
                incident.assignedToFirstName,
              lastName:
                incident.assignedToLastName,
            },

      createdAt: incident.createdAt,
      updatedAt: incident.updatedAt,
    }),
  )

  return {
    incidents,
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