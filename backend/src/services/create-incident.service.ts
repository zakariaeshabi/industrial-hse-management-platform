import type {
  ResultSetHeader,
  RowDataPacket,
} from 'mysql2'

import { databasePool } from '../config/database'
import { AppError } from '../middlewares/errorHandler'
import type { CreateIncidentBody } from '../validators/incident.validator'
import {
  calculateRisk,
  type RiskLevel,
} from '../utils/risk'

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

interface ExistingIncidentRow
  extends RowDataPacket {
  id: number
}

interface SiteRow extends RowDataPacket {
  id: number
}

interface UserVerificationRow
  extends RowDataPacket {
  id: number
}

interface IncidentRow extends RowDataPacket {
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

  assignedToId: number | null
  assignedToEmployeeNumber: string | null
  assignedToFirstName: string | null
  assignedToLastName: string | null

  createdAt: Date
  updatedAt: Date
}

export async function createIncident(
  body: CreateIncidentBody,
  reportedBy: number,
) {
  const connection =
    await databasePool.getConnection()

  try {
    await connection.beginTransaction()

    const [existingRows] =
      await connection.execute<
        ExistingIncidentRow[]
      >(
        `
          SELECT id
          FROM incidents
          WHERE reference = ?
          LIMIT 1
        `,
        [body.reference],
      )

    if (existingRows[0]) {
      throw new AppError(
        409,
        'Cette référence d’incident existe déjà.',
        'INCIDENT_REFERENCE_ALREADY_EXISTS',
      )
    }

    const [siteRows] =
      await connection.execute<SiteRow[]>(
        `
          SELECT id
          FROM sites
          WHERE id = ?
          LIMIT 1
        `,
        [body.siteId],
      )

    if (!siteRows[0]) {
      throw new AppError(
        422,
        'Le site sélectionné est introuvable.',
        'INVALID_INCIDENT_SITE',
      )
    }

    if (body.assignedToId) {
      const [assignedUserRows] =
        await connection.execute<
          UserVerificationRow[]
        >(
          `
            SELECT id
            FROM users
            WHERE id = ?
              AND is_active = 1
            LIMIT 1
          `,
          [body.assignedToId],
        )

      if (!assignedUserRows[0]) {
        throw new AppError(
          422,
          'Le responsable sélectionné est introuvable ou désactivé.',
          'INVALID_INCIDENT_ASSIGNEE',
        )
      }
    }

    const {
      riskScore,
      riskLevel,
    } = calculateRisk(
      body.severity,
      body.probability,
    )

    const [insertResult] =
      await connection.execute<ResultSetHeader>(
        `
          INSERT INTO incidents (
            reference,
            title,
            description,
            incident_type,
            severity,
            probability,
            risk_score,
            risk_level,
            site_id,
            area,
            occurred_at,
            reported_by,
            assigned_to,
            status,
            immediate_actions
          )
          VALUES (
            ?, ?, ?, ?, ?, ?,
            ?, ?, ?, ?, ?, ?,
            ?, 'REPORTED', ?
          )
        `,
        [
          body.reference,
          body.title,
          body.description,
          body.incidentType,
          body.severity,
          body.probability,
          riskScore,
          riskLevel,
          body.siteId,
          body.area ?? null,
          new Date(body.occurredAt),
          reportedBy,
          body.assignedToId ?? null,
          body.immediateActions ?? null,
        ],
      )

    const [incidentRows] =
      await connection.execute<IncidentRow[]>(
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

            assignee.id AS assignedToId,
            assignee.employee_number AS assignedToEmployeeNumber,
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
          WHERE incident.id = ?
          LIMIT 1
        `,
        [insertResult.insertId],
      )

    const incident = incidentRows[0]

    if (!incident) {
      throw new AppError(
        500,
        'Impossible de récupérer l’incident créé.',
        'INCIDENT_CREATION_FAILED',
      )
    }

    await connection.commit()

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
            },

      createdAt: incident.createdAt,
      updatedAt: incident.updatedAt,
    }
  } catch (error) {
    await connection.rollback()

    const errorCode =
      typeof error === 'object' &&
      error !== null &&
      'code' in error
        ? error.code
        : undefined

    if (errorCode === 'ER_DUP_ENTRY') {
      throw new AppError(
        409,
        'Cette référence d’incident existe déjà.',
        'INCIDENT_REFERENCE_ALREADY_EXISTS',
      )
    }

    throw error
  } finally {
    connection.release()
  }
}