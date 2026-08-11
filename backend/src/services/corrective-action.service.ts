import type { RowDataPacket } from 'mysql2'

import { databasePool } from '../config/database'
import { AppError } from '../middlewares/errorHandler'
import type {
  ListCorrectiveActionsQuery,
} from '../validators/corrective-action.validator'

interface CurrentUserRow extends RowDataPacket {
  roleCode: string
}

interface CountRow extends RowDataPacket {
  total: number
}

interface CorrectiveActionRow extends RowDataPacket {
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
  nonConformityStatus: string

  siteId: number
  siteCode: string
  siteName: string

  responsibleId: number
  responsibleEmployeeNumber: string
  responsibleFirstName: string
  responsibleLastName: string

  createdById: number
  createdByFirstName: string
  createdByLastName: string

  verifiedById: number | null
  verifiedByFirstName: string | null
  verifiedByLastName: string | null
}

interface CorrectiveActionListResult {
  correctiveActions: Array<
    Record<string, unknown>
  >
  pagination: {
    page: number
    limit: number
    total: number
    totalPages: number
    hasPreviousPage: boolean
    hasNextPage: boolean
  }
}

type SqlParameter = string | number

export async function listCorrectiveActions(
  filters: ListCorrectiveActionsQuery,
  currentUserId: number,
): Promise<CorrectiveActionListResult> {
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

  const conditions: string[] = []
  const parameters: SqlParameter[] = []

  if (currentUser.roleCode === 'INSPECTOR') {
    conditions.push(
      '(ca.responsible_id = ? OR ca.created_by = ?)',
    )
    parameters.push(
      currentUserId,
      currentUserId,
    )
  }

  if (filters.search) {
    const searchValue = `%${filters.search}%`

    conditions.push(`
      (
        ca.reference LIKE ?
        OR ca.title LIKE ?
        OR nc.reference LIKE ?
      )
    `)

    parameters.push(
      searchValue,
      searchValue,
      searchValue,
    )
  }

  if (filters.status !== 'all') {
    conditions.push('ca.status = ?')
    parameters.push(filters.status)
  }

  if (filters.priority !== 'all') {
    conditions.push('ca.priority = ?')
    parameters.push(filters.priority)
  }

  if (filters.nonConformityId) {
    conditions.push(
      'ca.non_conformity_id = ?',
    )
    parameters.push(
      filters.nonConformityId,
    )
  }

  if (filters.responsibleId) {
    conditions.push(
      'ca.responsible_id = ?',
    )
    parameters.push(
      filters.responsibleId,
    )
  }

  if (filters.overdue === 'yes') {
    conditions.push(`
      ca.due_date < CURRENT_DATE
      AND ca.status NOT IN (
        'COMPLETED',
        'CANCELLED'
      )
    `)
  }

  if (filters.overdue === 'no') {
    conditions.push(`
      (
        ca.due_date >= CURRENT_DATE
        OR ca.status IN (
          'COMPLETED',
          'CANCELLED'
        )
      )
    `)
  }

  const whereClause =
    conditions.length > 0
      ? `WHERE ${conditions.join(' AND ')}`
      : ''

  const [countRows] =
    await databasePool.execute<CountRow[]>(
      `
        SELECT COUNT(*) AS total
        FROM corrective_actions AS ca
        INNER JOIN non_conformities AS nc
          ON nc.id = ca.non_conformity_id
        ${whereClause}
      `,
      parameters,
    )

  const total = Number(
    countRows[0]?.total ?? 0,
  )

  const offset =
    (filters.page - 1) * filters.limit

  const [rows] =
    await databasePool.execute<
      CorrectiveActionRow[]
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
          nc.status AS nonConformityStatus,

          site.id AS siteId,
          site.code AS siteCode,
          site.name AS siteName,

          responsible.id AS responsibleId,
          responsible.employee_number
            AS responsibleEmployeeNumber,
          responsible.first_name
            AS responsibleFirstName,
          responsible.last_name
            AS responsibleLastName,

          creator.id AS createdById,
          creator.first_name
            AS createdByFirstName,
          creator.last_name
            AS createdByLastName,

          verifier.id AS verifiedById,
          verifier.first_name
            AS verifiedByFirstName,
          verifier.last_name
            AS verifiedByLastName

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

        ${whereClause}

        ORDER BY
          FIELD(
            ca.priority,
            'CRITICAL',
            'HIGH',
            'MEDIUM',
            'LOW'
          ),
          ca.due_date ASC,
          ca.created_at DESC

        LIMIT ?
        OFFSET ?
      `,
      [
        ...parameters,
        filters.limit,
        offset,
      ],
    )

  const correctiveActions = rows.map(
    (row) => ({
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
      isOverdue: Boolean(
        row.isOverdue,
      ),

      nonConformity: {
        id: row.nonConformityId,
        reference:
          row.nonConformityReference,
        title:
          row.nonConformityTitle,
        status:
          row.nonConformityStatus,
      },

      site: {
        id: row.siteId,
        code: row.siteCode,
        name: row.siteName,
      },

      responsible: {
        id: row.responsibleId,
        employeeNumber:
          row.responsibleEmployeeNumber,
        firstName:
          row.responsibleFirstName,
        lastName:
          row.responsibleLastName,
      },

      createdBy: {
        id: row.createdById,
        firstName:
          row.createdByFirstName,
        lastName:
          row.createdByLastName,
      },

      verifiedBy:
        row.verifiedById === null
          ? null
          : {
              id: row.verifiedById,
              firstName:
                row.verifiedByFirstName,
              lastName:
                row.verifiedByLastName,
            },
    }),
  )

  const totalPages =
    total === 0
      ? 0
      : Math.ceil(
          total / filters.limit,
        )

  return {
    correctiveActions,
    pagination: {
      page: filters.page,
      limit: filters.limit,
      total,
      totalPages,
      hasPreviousPage:
        filters.page > 1,
      hasNextPage:
        filters.page < totalPages,
    },
  }
}