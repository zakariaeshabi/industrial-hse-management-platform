import type { RowDataPacket } from 'mysql2'

import { databasePool } from '../config/database'
import { AppError } from '../middlewares/errorHandler'

type ChecklistStatus =
  | 'DRAFT'
  | 'PUBLISHED'
  | 'ARCHIVED'

interface ChecklistArchiveRow extends RowDataPacket {
  id: number
  reference: string
  title: string
  status: ChecklistStatus
}

interface ArchivedChecklistRow extends RowDataPacket {
  id: number
  reference: string
  title: string
  status: ChecklistStatus
  updatedAt: Date
}

export async function archiveChecklist(
  checklistId: number,
): Promise<ArchivedChecklistRow> {
  const connection = await databasePool.getConnection()

  try {
    await connection.beginTransaction()

    const [checklistRows] =
      await connection.execute<ChecklistArchiveRow[]>(
        `
          SELECT
            id,
            reference,
            title,
            status
          FROM checklists
          WHERE id = ?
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

    if (checklist.status !== 'PUBLISHED') {
      throw new AppError(
        409,
        'Seule une checklist publiée peut être archivée.',
        'CHECKLIST_NOT_PUBLISHED',
      )
    }

    await connection.execute(
      `
        UPDATE checklists
        SET status = 'ARCHIVED'
        WHERE id = ?
      `,
      [checklistId],
    )

    const [archivedRows] =
      await connection.execute<ArchivedChecklistRow[]>(
        `
          SELECT
            id,
            reference,
            title,
            status,
            updated_at AS updatedAt
          FROM checklists
          WHERE id = ?
          LIMIT 1
        `,
        [checklistId],
      )

    const archivedChecklist = archivedRows[0]

    if (!archivedChecklist) {
      throw new Error(
        'Impossible de récupérer la checklist archivée.',
      )
    }

    await connection.commit()

    return archivedChecklist
  } catch (error) {
    await connection.rollback()
    throw error
  } finally {
    connection.release()
  }
}