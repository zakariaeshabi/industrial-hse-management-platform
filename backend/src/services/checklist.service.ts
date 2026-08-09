import type { RowDataPacket } from 'mysql2'

import { databasePool } from '../config/database'
import type { ListChecklistsQuery } from '../validators/checklist.validator'

interface ChecklistRow extends RowDataPacket {
  id: number
  reference: string
  title: string
  description: string | null
  version_number: number
  status: 'DRAFT' | 'PUBLISHED' | 'ARCHIVED'
  estimated_duration_minutes: number | null
  published_at: Date | string | null
  created_at: Date | string
  updated_at: Date | string
  category_code: string
  category_name: string
  creator_id: number
  creator_first_name: string
  creator_last_name: string
  approver_id: number | null
  approver_first_name: string | null
  approver_last_name: string | null
  question_count: number | string
}

interface CountRow extends RowDataPacket {
  total: number | string
}

export async function listChecklists(
  filters: ListChecklistsQuery,
) {
  const conditions: string[] = []
  const parameters: Array<string | number> = []

  if (filters.search) {
    const searchValue = `%${filters.search}%`

    conditions.push(`
      (
        c.reference LIKE ?
        OR c.title LIKE ?
        OR c.description LIKE ?
      )
    `)

    parameters.push(
      searchValue,
      searchValue,
      searchValue,
    )
  }

  if (filters.status !== 'all') {
    conditions.push('c.status = ?')
    parameters.push(filters.status)
  }

  if (filters.category) {
    conditions.push('category.code = ?')
    parameters.push(filters.category.toUpperCase())
  }

  const whereClause =
    conditions.length > 0
      ? `WHERE ${conditions.join(' AND ')}`
      : ''

  const [countRows] =
    await databasePool.execute<CountRow[]>(
      `
        SELECT COUNT(*) AS total
        FROM checklists AS c
        INNER JOIN checklist_categories AS category
          ON category.id = c.category_id
        ${whereClause}
      `,
      parameters,
    )

  const total = Number(countRows[0]?.total ?? 0)
  const offset = (filters.page - 1) * filters.limit

  const [rows] =
    await databasePool.execute<ChecklistRow[]>(
      `
        SELECT
          c.id,
          c.reference,
          c.title,
          c.description,
          c.version_number,
          c.status,
          c.estimated_duration_minutes,
          c.published_at,
          c.created_at,
          c.updated_at,
          category.code AS category_code,
          category.name AS category_name,
          creator.id AS creator_id,
          creator.first_name AS creator_first_name,
          creator.last_name AS creator_last_name,
          approver.id AS approver_id,
          approver.first_name AS approver_first_name,
          approver.last_name AS approver_last_name,
          (
            SELECT COUNT(*)
            FROM checklist_questions AS question
            WHERE question.checklist_id = c.id
          ) AS question_count
        FROM checklists AS c
        INNER JOIN checklist_categories AS category
          ON category.id = c.category_id
        INNER JOIN users AS creator
          ON creator.id = c.created_by
        LEFT JOIN users AS approver
          ON approver.id = c.approved_by
        ${whereClause}
        ORDER BY c.updated_at DESC, c.id DESC
        LIMIT ?
        OFFSET ?
      `,
      [...parameters, filters.limit, offset],
    )

  const totalPages =
    total === 0
      ? 0
      : Math.ceil(total / filters.limit)

  return {
    checklists: rows.map((checklist) => ({
      id: checklist.id,
      reference: checklist.reference,
      title: checklist.title,
      description: checklist.description,
      versionNumber: checklist.version_number,
      status: checklist.status,
      estimatedDurationMinutes:
        checklist.estimated_duration_minutes,
      questionCount: Number(
        checklist.question_count,
      ),
      publishedAt: checklist.published_at,
      createdAt: checklist.created_at,
      updatedAt: checklist.updated_at,
      category: {
        code: checklist.category_code,
        name: checklist.category_name,
      },
      createdBy: {
        id: checklist.creator_id,
        firstName: checklist.creator_first_name,
        lastName: checklist.creator_last_name,
      },
      approvedBy: checklist.approver_id
        ? {
            id: checklist.approver_id,
            firstName:
              checklist.approver_first_name,
            lastName:
              checklist.approver_last_name,
          }
        : null,
    })),
    pagination: {
      page: filters.page,
      limit: filters.limit,
      total,
      totalPages,
      hasPreviousPage: filters.page > 1,
      hasNextPage: filters.page < totalPages,
    },
  }
}