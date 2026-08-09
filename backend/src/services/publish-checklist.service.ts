import type { RowDataPacket } from 'mysql2'

import { databasePool } from '../config/database'
import { AppError } from '../middlewares/errorHandler'

type ChecklistStatus =
  | 'DRAFT'
  | 'PUBLISHED'
  | 'ARCHIVED'

interface ChecklistPublicationRow extends RowDataPacket {
  id: number
  reference: string
  title: string
  status: ChecklistStatus
  questionCount: number
}

interface PublishedChecklistRow extends RowDataPacket {
  id: number
  reference: string
  title: string
  status: ChecklistStatus
  approvedBy: number | null
  publishedAt: Date | null
}

export async function publishChecklist(
  checklistId: number,
  approvedBy: number,
): Promise<PublishedChecklistRow> {
  const connection = await databasePool.getConnection()

  try {
    await connection.beginTransaction()

    const [checklistRows] =
      await connection.execute<ChecklistPublicationRow[]>(
        `
          SELECT
            c.id,
            c.reference,
            c.title,
            c.status,
            (
              SELECT COUNT(*)
              FROM checklist_questions AS question
              WHERE question.checklist_id = c.id
            ) AS questionCount
          FROM checklists AS c
          WHERE c.id = ?
          LIMIT 1
          FOR UPDATE
        `,
        [checklistId],
      )

    const checklist = checklistRows[0]

    if (!checklist) {
      throw new AppError(
        404,
        'La checklist demandée est introuvable.',
        'CHECKLIST_NOT_FOUND',
      )
    }

    if (checklist.status !== 'DRAFT') {
      throw new AppError(
        409,
        'Seule une checklist en brouillon peut être publiée.',
        'CHECKLIST_NOT_DRAFT',
      )
    }

    if (Number(checklist.questionCount) === 0) {
      throw new AppError(
        409,
        'La checklist doit contenir au moins une question.',
        'CHECKLIST_HAS_NO_QUESTIONS',
      )
    }

    await connection.execute(
      `
        UPDATE checklists
        SET
          status = 'PUBLISHED',
          approved_by = ?,
          published_at = CURRENT_TIMESTAMP
        WHERE id = ?
      `,
      [approvedBy, checklistId],
    )

    const [publishedRows] =
      await connection.execute<PublishedChecklistRow[]>(
        `
          SELECT
            id,
            reference,
            title,
            status,
            approved_by AS approvedBy,
            published_at AS publishedAt
          FROM checklists
          WHERE id = ?
          LIMIT 1
        `,
        [checklistId],
      )

    const publishedChecklist = publishedRows[0]

    if (!publishedChecklist) {
      throw new Error(
        'Impossible de récupérer la checklist publiée.',
      )
    }

    await connection.commit()

    return publishedChecklist
  } catch (error) {
    await connection.rollback()
    throw error
  } finally {
    connection.release()
  }
}