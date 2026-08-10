import type { RowDataPacket } from 'mysql2'

import { databasePool } from '../config/database'
import { AppError } from '../middlewares/errorHandler'

type InspectionStatus =
  | 'PLANNED'
  | 'IN_PROGRESS'
  | 'COMPLETED'
  | 'CANCELLED'

interface InspectionCancellationRow
  extends RowDataPacket {
  id: number
  reference: string
  title: string
  status: InspectionStatus
  cancellationReason: string | null
  scheduledAt: Date
  startedAt: Date | null
  completedAt: Date | null
  updatedAt: Date
}

export async function cancelInspection(
  inspectionId: number,
  cancellationReason: string,
) {
  const connection =
    await databasePool.getConnection()

  try {
    await connection.beginTransaction()

    const [inspectionRows] =
      await connection.execute<
        InspectionCancellationRow[]
      >(
        `
          SELECT
            id,
            reference,
            title,
            status,
            cancellation_reason AS cancellationReason,
            scheduled_at AS scheduledAt,
            started_at AS startedAt,
            completed_at AS completedAt,
            updated_at AS updatedAt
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
        'Inspection introuvable.',
        'INSPECTION_NOT_FOUND',
      )
    }

    if (inspection.status === 'COMPLETED') {
      throw new AppError(
        409,
        'Une inspection terminée ne peut pas être annulée.',
        'COMPLETED_INSPECTION_CANNOT_BE_CANCELLED',
      )
    }

    if (inspection.status === 'CANCELLED') {
      throw new AppError(
        409,
        'Cette inspection est déjà annulée.',
        'INSPECTION_ALREADY_CANCELLED',
      )
    }

    await connection.execute(
      `
        UPDATE inspections
        SET
          status = 'CANCELLED',
          cancellation_reason = ?,
          updated_at = CURRENT_TIMESTAMP
        WHERE id = ?
      `,
      [
        cancellationReason,
        inspectionId,
      ],
    )

    const [updatedRows] =
      await connection.execute<
        InspectionCancellationRow[]
      >(
        `
          SELECT
            id,
            reference,
            title,
            status,
            cancellation_reason AS cancellationReason,
            scheduled_at AS scheduledAt,
            started_at AS startedAt,
            completed_at AS completedAt,
            updated_at AS updatedAt
          FROM inspections
          WHERE id = ?
          LIMIT 1
        `,
        [inspectionId],
      )

    const cancelledInspection = updatedRows[0]

    if (!cancelledInspection) {
      throw new AppError(
        500,
        'Impossible de récupérer l’inspection annulée.',
        'INSPECTION_CANCELLATION_FAILED',
      )
    }

    await connection.commit()

    return {
      id: cancelledInspection.id,
      reference: cancelledInspection.reference,
      title: cancelledInspection.title,
      status: cancelledInspection.status,
      cancellationReason:
        cancelledInspection.cancellationReason,
      scheduledAt:
        cancelledInspection.scheduledAt,
      startedAt: cancelledInspection.startedAt,
      completedAt:
        cancelledInspection.completedAt,
      updatedAt: cancelledInspection.updatedAt,
    }
  } catch (error) {
    await connection.rollback()
    throw error
  } finally {
    connection.release()
  }
}