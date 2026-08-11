import type { RowDataPacket } from 'mysql2'

import { databasePool } from '../config/database'
import { AppError } from '../middlewares/errorHandler'

interface CurrentUserRow extends RowDataPacket {
  roleCode: string
}

interface CorrectiveActionDetailRow
  extends RowDataPacket {
  id: number
  reference: string
  title: string
  description: string
  priority: string
  dueDate: Date | string
  status: string
  progressPercent: number
  completionNotes: string | null
  completedAt: Date | string | null
  verifiedAt: Date | string | null
  createdAt: Date | string
  updatedAt: Date | string
  isOverdue: number

  nonConformityId: number
  nonConformityReference: string
  nonConformityTitle: string
  nonConformitySeverity: string
  nonConformityRiskLevel: string
  nonConformityStatus: string
  nonConformityDueDate:
    | Date
    | string
    | null

  siteId: number
  siteCode: string
  siteName: string
  siteLocation: string | null

  responsibleId: number
  responsibleEmployeeNumber: string
  responsibleFirstName: string
  responsibleLastName: string
  responsibleEmail: string

  createdById: number
  createdByEmployeeNumber: string
  createdByFirstName: string
  createdByLastName: string
  createdByEmail: string

  verifiedById: number | null
  verifiedByEmployeeNumber: string | null
  verifiedByFirstName: string | null
  verifiedByLastName: string | null
  verifiedByEmail: string | null
}

export async function getCorrectiveActionDetail(
  correctiveActionId: number,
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

  const parameters: number[] = [
    correctiveActionId,
  ]

  let accessCondition = ''

  if (currentUser.roleCode === 'INSPECTOR') {
    accessCondition = `
      AND (
        ca.responsible_id = ?
        OR ca.created_by = ?
      )
    `

    parameters.push(
      currentUserId,
      currentUserId,
    )
  }

  const [rows] =
    await databasePool.execute<
      CorrectiveActionDetailRow[]
    >(
      `
        SELECT
          ca.id,
          ca.reference,
          ca.title,
          ca.description,
          ca.priority,
          ca.due_date AS dueDate,
          ca.status,
          ca.progress_percent
            AS progressPercent,
          ca.completion_notes
            AS completionNotes,
          ca.completed_at AS completedAt,
          ca.verified_at AS verifiedAt,
          ca.created_at AS createdAt,
          ca.updated_at AS updatedAt,

          (
            ca.due_date < CURRENT_DATE
            AND ca.status NOT IN (
              'COMPLETED',
              'CANCELLED'
            )
          ) AS isOverdue,

          nc.id AS nonConformityId,
          nc.reference
            AS nonConformityReference,
          nc.title AS nonConformityTitle,
          nc.severity
            AS nonConformitySeverity,
          nc.risk_level
            AS nonConformityRiskLevel,
          nc.status
            AS nonConformityStatus,
          nc.due_date
            AS nonConformityDueDate,

          site.id AS siteId,
          site.code AS siteCode,
          site.name AS siteName,
          site.location AS siteLocation,

          responsible.id AS responsibleId,
          responsible.employee_number
            AS responsibleEmployeeNumber,
          responsible.first_name
            AS responsibleFirstName,
          responsible.last_name
            AS responsibleLastName,
          responsible.email
            AS responsibleEmail,

          creator.id AS createdById,
          creator.employee_number
            AS createdByEmployeeNumber,
          creator.first_name
            AS createdByFirstName,
          creator.last_name
            AS createdByLastName,
          creator.email AS createdByEmail,

          verifier.id AS verifiedById,
          verifier.employee_number
            AS verifiedByEmployeeNumber,
          verifier.first_name
            AS verifiedByFirstName,
          verifier.last_name
            AS verifiedByLastName,
          verifier.email AS verifiedByEmail

        FROM corrective_actions AS ca

        INNER JOIN non_conformities AS nc
          ON nc.id = ca.non_conformity_id

        INNER JOIN sites AS site
          ON site.id = nc.site_id

        INNER JOIN users AS responsible
          ON responsible.id =
            ca.responsible_id

        INNER JOIN users AS creator
          ON creator.id = ca.created_by

        LEFT JOIN users AS verifier
          ON verifier.id = ca.verified_by

        WHERE ca.id = ?
        ${accessCondition}
        LIMIT 1
      `,
      parameters,
    )

  const row = rows[0]

  if (!row) {
    throw new AppError(
      404,
      'Action corrective introuvable.',
      'CORRECTIVE_ACTION_NOT_FOUND',
    )
  }

  return {
    id: row.id,
    reference: row.reference,
    title: row.title,
    description: row.description,
    priority: row.priority,
    dueDate: row.dueDate,
    status: row.status,
    progressPercent:
      row.progressPercent,
    completionNotes:
      row.completionNotes,
    completedAt: row.completedAt,
    verifiedAt: row.verifiedAt,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
    isOverdue: Boolean(row.isOverdue),

    nonConformity: {
      id: row.nonConformityId,
      reference:
        row.nonConformityReference,
      title: row.nonConformityTitle,
      severity:
        row.nonConformitySeverity,
      riskLevel:
        row.nonConformityRiskLevel,
      status:
        row.nonConformityStatus,
      dueDate:
        row.nonConformityDueDate,
    },

    site: {
      id: row.siteId,
      code: row.siteCode,
      name: row.siteName,
      location: row.siteLocation,
    },

    responsible: {
      id: row.responsibleId,
      employeeNumber:
        row.responsibleEmployeeNumber,
      firstName:
        row.responsibleFirstName,
      lastName:
        row.responsibleLastName,
      email: row.responsibleEmail,
    },

    createdBy: {
      id: row.createdById,
      employeeNumber:
        row.createdByEmployeeNumber,
      firstName:
        row.createdByFirstName,
      lastName:
        row.createdByLastName,
      email: row.createdByEmail,
    },

    verifiedBy:
      row.verifiedById === null
        ? null
        : {
            id: row.verifiedById,
            employeeNumber:
              row.verifiedByEmployeeNumber,
            firstName:
              row.verifiedByFirstName,
            lastName:
              row.verifiedByLastName,
            email:
              row.verifiedByEmail,
          },
  }
}