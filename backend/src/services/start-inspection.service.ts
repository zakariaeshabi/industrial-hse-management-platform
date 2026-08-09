import type { RowDataPacket } from 'mysql2'

import { databasePool } from '../config/database'
import { AppError } from '../middlewares/errorHandler'

type InspectionStatus =
  | 'PLANNED'
  | 'IN_PROGRESS'
  | 'COMPLETED'
  | 'CANCELLED'

interface InspectionStartRow extends RowDataPacket {
  id: number
  reference: string
  title: string
  status: InspectionStatus
  inspectorId: number
}

interface StartedInspectionRow extends RowDataPacket {
  id: number
  reference: string
  title: string
  status: InspectionStatus
  inspectorId: number
  scheduledAt: Date
  startedAt: Date | null
  updatedAt: Date
}

export async function startInspection(
  inspectionId: number,
  currentUserId: number,
): Promise<StartedInspectionRow> {
  const connection = await databasePool.getConnection()

  try {
    await connection.beginTransaction()

    const [inspectionRows] =
      await connection.execute<InspectionStartRow[]>(
        `
          SELECT
            id,
            reference,
            title,
            status,
            inspector_id AS inspectorId
          FROM inspections
          WHERE id = ?
          LIMIT 1
          FOR UPDATE
        `,
        [inspectionId],
      )

    const inspection = inspectionRows[0]

    if (!inspection) {
      throw new AppError(
        404,
        'L’inspection demandée est introuvable.',
        'INSPECTION_NOT_FOUND',
      )
    }

    if (inspection.inspectorId !== currentUserId) {
      throw new AppError(
        403,
        'Seul l’inspecteur affecté peut démarrer cette inspection.',
        'NOT_ASSIGNED_INSPECTOR',
      )
    }

    if (inspection.status !== 'PLANNED') {
      throw new AppError(
        409,
        'Seule une inspection planifiée peut être démarrée.',
        'INSPECTION_NOT_PLANNED',
      )
    }

    await connection.execute(
      `
        UPDATE inspections
        SET
          status = 'IN_PROGRESS',
          started_at = CURRENT_TIMESTAMP
        WHERE id = ?
      `,
      [inspectionId],
    )

    const [startedRows] =
      await connection.execute<StartedInspectionRow[]>(
        `
          SELECT
            id,
            reference,
            title,
            status,
            inspector_id AS inspectorId,
            scheduled_at AS scheduledAt,
            started_at AS startedAt,
            updated_at AS updatedAt
          FROM inspections
          WHERE id = ?
          LIMIT 1
        `,
        [inspectionId],
      )

    const startedInspection = startedRows[0]

    if (!startedInspection) {
      throw new Error(
        'Impossible de récupérer l’inspection démarrée.',
      )
    }

    await connection.commit()

    return startedInspection
  } catch (error) {
    await connection.rollback()
    throw error
  } finally {
    connection.release()
  }
}