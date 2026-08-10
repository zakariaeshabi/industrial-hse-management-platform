import type { RowDataPacket } from 'mysql2'

import { databasePool } from '../config/database'
import { AppError } from '../middlewares/errorHandler'

interface CurrentUserRow extends RowDataPacket {
  roleCode: string
}

interface NonConformityDetailRow extends RowDataPacket {
  id: number
  reference: string
  title: string
  description: string
  requirementReference: string | null
  severity: string
  riskLevel: string
  area: string | null
  dueDate: Date | string | null
  status: string
  rootCause: string | null
  closureComment: string | null
  closedAt: Date | string | null
  createdAt: Date | string
  updatedAt: Date | string

  siteId: number
  siteCode: string
  siteName: string
  siteLocation: string | null

  inspectionId: number | null
  inspectionReference: string | null
  inspectionTitle: string | null
  inspectionStatus: string | null

  incidentId: number | null
  incidentReference: string | null
  incidentTitle: string | null
  incidentStatus: string | null

  detectedById: number
  detectedByEmployeeNumber: string
  detectedByFirstName: string
  detectedByLastName: string
  detectedByEmail: string

  assignedToId: number | null
  assignedToEmployeeNumber: string | null
  assignedToFirstName: string | null
  assignedToLastName: string | null
  assignedToEmail: string | null

  closedById: number | null
  closedByEmployeeNumber: string | null
  closedByFirstName: string | null
  closedByLastName: string | null
  closedByEmail: string | null
}

export async function getNonConformityDetail(
  nonConformityId: number,
  currentUserId: number,
): Promise<Record<string, unknown>> {
  const [currentUserRows] =
    await databasePool.execute<CurrentUserRow[]>(
      `
        SELECT
          roles.code AS roleCode
        FROM users
        INNER JOIN roles
          ON roles.id = users.role_id
        WHERE users.id = ?
          AND users.is_active = 1
        LIMIT 1
      `,
      [currentUserId],
    )

  const currentUser = currentUserRows[0]

  if (!currentUser) {
    throw new AppError(
      401,
      'Authentification requise.',
      'AUTHENTICATION_REQUIRED',
    )
  }

  const parameters: number[] = [nonConformityId]
  let accessCondition = ''

  if (currentUser.roleCode === 'INSPECTOR') {
    accessCondition = `
      AND (
        nc.detected_by = ?
        OR nc.assigned_to = ?
      )
    `

    parameters.push(currentUserId, currentUserId)
  }

  const [rows] =
    await databasePool.execute<NonConformityDetailRow[]>(
      `
        SELECT
          nc.id,
          nc.reference,
          nc.title,
          nc.description,
          nc.requirement_reference AS requirementReference,
          nc.severity,
          nc.risk_level AS riskLevel,
          nc.area,
          nc.due_date AS dueDate,
          nc.status,
          nc.root_cause AS rootCause,
          nc.closure_comment AS closureComment,
          nc.closed_at AS closedAt,
          nc.created_at AS createdAt,
          nc.updated_at AS updatedAt,

          site.id AS siteId,
          site.code AS siteCode,
          site.name AS siteName,
          site.location AS siteLocation,

          inspection.id AS inspectionId,
          inspection.reference AS inspectionReference,
          inspection.title AS inspectionTitle,
          inspection.status AS inspectionStatus,

          incident.id AS incidentId,
          incident.reference AS incidentReference,
          incident.title AS incidentTitle,
          incident.status AS incidentStatus,

          detected_by.id AS detectedById,
          detected_by.employee_number
            AS detectedByEmployeeNumber,
          detected_by.first_name AS detectedByFirstName,
          detected_by.last_name AS detectedByLastName,
          detected_by.email AS detectedByEmail,

          assigned_to.id AS assignedToId,
          assigned_to.employee_number
            AS assignedToEmployeeNumber,
          assigned_to.first_name AS assignedToFirstName,
          assigned_to.last_name AS assignedToLastName,
          assigned_to.email AS assignedToEmail,

          closed_by.id AS closedById,
          closed_by.employee_number
            AS closedByEmployeeNumber,
          closed_by.first_name AS closedByFirstName,
          closed_by.last_name AS closedByLastName,
          closed_by.email AS closedByEmail

        FROM non_conformities AS nc

        INNER JOIN sites AS site
          ON site.id = nc.site_id

        INNER JOIN users AS detected_by
          ON detected_by.id = nc.detected_by

        LEFT JOIN users AS assigned_to
          ON assigned_to.id = nc.assigned_to

        LEFT JOIN users AS closed_by
          ON closed_by.id = nc.closed_by

        LEFT JOIN inspections AS inspection
          ON inspection.id = nc.inspection_id

        LEFT JOIN incidents AS incident
          ON incident.id = nc.incident_id

        WHERE nc.id = ?
        ${accessCondition}
        LIMIT 1
      `,
      parameters,
    )

  const row = rows[0]

  if (!row) {
    throw new AppError(
      404,
      'Non-conformité introuvable.',
      'NON_CONFORMITY_NOT_FOUND',
    )
  }

  return {
    id: row.id,
    reference: row.reference,
    title: row.title,
    description: row.description,
    requirementReference: row.requirementReference,
    severity: row.severity,
    riskLevel: row.riskLevel,
    area: row.area,
    dueDate: row.dueDate,
    status: row.status,
    rootCause: row.rootCause,
    closureComment: row.closureComment,
    closedAt: row.closedAt,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,

    site: {
      id: row.siteId,
      code: row.siteCode,
      name: row.siteName,
      location: row.siteLocation,
    },

    inspection:
      row.inspectionId === null
        ? null
        : {
            id: row.inspectionId,
            reference: row.inspectionReference,
            title: row.inspectionTitle,
            status: row.inspectionStatus,
          },

    incident:
      row.incidentId === null
        ? null
        : {
            id: row.incidentId,
            reference: row.incidentReference,
            title: row.incidentTitle,
            status: row.incidentStatus,
          },

    detectedBy: {
      id: row.detectedById,
      employeeNumber: row.detectedByEmployeeNumber,
      firstName: row.detectedByFirstName,
      lastName: row.detectedByLastName,
      email: row.detectedByEmail,
    },

    assignedTo:
      row.assignedToId === null
        ? null
        : {
            id: row.assignedToId,
            employeeNumber: row.assignedToEmployeeNumber,
            firstName: row.assignedToFirstName,
            lastName: row.assignedToLastName,
            email: row.assignedToEmail,
          },

    closedBy:
      row.closedById === null
        ? null
        : {
            id: row.closedById,
            employeeNumber: row.closedByEmployeeNumber,
            firstName: row.closedByFirstName,
            lastName: row.closedByLastName,
            email: row.closedByEmail,
          },
  }
}