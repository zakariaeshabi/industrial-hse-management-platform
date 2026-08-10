import type { RowDataPacket } from 'mysql2'

import { databasePool } from '../config/database'
import { AppError } from '../middlewares/errorHandler'
import type { RiskLevel } from '../utils/risk'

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

interface UserAccessRow extends RowDataPacket {
  roleCode: string
}

interface IncidentDetailRow
  extends RowDataPacket {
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
  rootCause: string | null
  resolvedAt: Date | null

  siteId: number
  siteCode: string
  siteName: string
  siteLocation: string | null

  reportedById: number
  reportedByEmployeeNumber: string
  reportedByFirstName: string
  reportedByLastName: string
  reportedByEmail: string

  assignedToId: number | null
  assignedToEmployeeNumber: string | null
  assignedToFirstName: string | null
  assignedToLastName: string | null
  assignedToEmail: string | null

  createdAt: Date
  updatedAt: Date
}

export async function getIncidentDetail(
  incidentId: number,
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

  const [incidentRows] =
    await databasePool.execute<
      IncidentDetailRow[]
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
          incident.root_cause AS rootCause,
          incident.resolved_at AS resolvedAt,

          site.id AS siteId,
          site.code AS siteCode,
          site.name AS siteName,
          site.location AS siteLocation,

          reporter.id AS reportedById,
          reporter.employee_number AS reportedByEmployeeNumber,
          reporter.first_name AS reportedByFirstName,
          reporter.last_name AS reportedByLastName,
          reporter.email AS reportedByEmail,

          assignee.id AS assignedToId,
          assignee.employee_number AS assignedToEmployeeNumber,
          assignee.first_name AS assignedToFirstName,
          assignee.last_name AS assignedToLastName,
          assignee.email AS assignedToEmail,

          incident.created_at AS createdAt,
          incident.updated_at AS updatedAt
        FROM incidents AS incident
        INNER JOIN sites AS site
          ON site.id = incident.site_id
        INNER JOIN users AS reporter
          ON reporter.id = incident.reported_by
        LEFT JOIN users AS assignee
          ON assignee.id = incident.assigned_to
        WHERE incident.id = ?
        LIMIT 1
      `,
      [incidentId],
    )

  const incident = incidentRows[0]

  if (!incident) {
    throw new AppError(
      404,
      'Incident introuvable.',
      'INCIDENT_NOT_FOUND',
    )
  }

  if (
    access.roleCode === 'INSPECTOR' &&
    incident.reportedById !== currentUserId &&
    incident.assignedToId !== currentUserId
  ) {
    throw new AppError(
      403,
      'Vous ne pouvez pas consulter cet incident.',
      'INCIDENT_ACCESS_DENIED',
    )
  }

  return {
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
    rootCause: incident.rootCause,
    resolvedAt: incident.resolvedAt,

    site: {
      id: incident.siteId,
      code: incident.siteCode,
      name: incident.siteName,
      location: incident.siteLocation,
    },

    reportedBy: {
      id: incident.reportedById,
      employeeNumber:
        incident.reportedByEmployeeNumber,
      firstName:
        incident.reportedByFirstName,
      lastName:
        incident.reportedByLastName,
      email: incident.reportedByEmail,
    },

    assignedTo:
      incident.assignedToId === null
        ? null
        : {
            id: incident.assignedToId,
            employeeNumber:
              incident.assignedToEmployeeNumber,
            firstName:
              incident.assignedToFirstName,
            lastName:
              incident.assignedToLastName,
            email:
              incident.assignedToEmail,
          },

    createdAt: incident.createdAt,
    updatedAt: incident.updatedAt,
  }
}