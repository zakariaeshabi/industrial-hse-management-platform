import type { RowDataPacket } from 'mysql2'

import { databasePool } from '../config/database'
import { AppError } from '../middlewares/errorHandler'

interface ActiveUserRow extends RowDataPacket {
  id: number
}

interface CorrectiveActionRow
  extends RowDataPacket {
  id: number
  reference: string
  nonConformityId: number
  responsibleId: number
  status: string
  progressPercent: number
}

interface RemainingActionRow
  extends RowDataPacket {
  total: number
}

interface VerifiedActionRow
  extends RowDataPacket {
  id: number
  reference: string
  status: string
  progressPercent: number
  completedAt: Date | string | null
  verifiedAt: Date | string
  updatedAt: Date | string

  nonConformityId: number
  nonConformityReference: string
  nonConformityStatus: string

  verifiedById: number
  verifiedByEmployeeNumber: string
  verifiedByFirstName: string
  verifiedByLastName: string
}

export async function verifyCorrectiveAction(
  correctiveActionId: number,
  verifiedBy: number,
): Promise<Record<string, unknown>> {
  const connection =
    await databasePool.getConnection()

  try {
    await connection.beginTransaction()

    const [userRows] =
      await connection.execute<
        ActiveUserRow[]
      >(
        `
          SELECT id
          FROM users
          WHERE id = ?
            AND is_active = 1
          LIMIT 1
        `,
        [verifiedBy],
      )

    if (!userRows[0]) {
      throw new AppError(
        401,
        'Authentification requise.',
        'AUTHENTICATION_REQUIRED',
      )
    }

    const [actionRows] =
      await connection.execute<
        CorrectiveActionRow[]
      >(
        `
          SELECT
            id,
            reference,
            non_conformity_id
              AS nonConformityId,
            responsible_id
              AS responsibleId,
            status,
            progress_percent
              AS progressPercent
          FROM corrective_actions
          WHERE id = ?
          LIMIT 1
          FOR UPDATE
        `,
        [correctiveActionId],
      )

    const action = actionRows[0]

    if (!action) {
      throw new AppError(
        404,
        'Action corrective introuvable.',
        'CORRECTIVE_ACTION_NOT_FOUND',
      )
    }

    if (
      action.status !==
        'PENDING_VERIFICATION' ||
      action.progressPercent !== 100
    ) {
      throw new AppError(
        409,
        'Cette action corrective n’est pas prête pour la vérification.',
        'CORRECTIVE_ACTION_NOT_READY',
      )
    }

    await connection.execute(
      `
        UPDATE corrective_actions
        SET
          status = 'COMPLETED',
          verified_by = ?,
          verified_at = CURRENT_TIMESTAMP
        WHERE id = ?
      `,
      [
        verifiedBy,
        correctiveActionId,
      ],
    )

    await connection.execute(
      `
        INSERT INTO notifications (
          user_id,
          notification_type,
          title,
          message,
          related_entity_type,
          related_entity_id
        )
        VALUES (
          ?,
          'INFO',
          ?,
          ?,
          'CORRECTIVE_ACTION',
          ?
        )
      `,
      [
        action.responsibleId,
        'Action corrective validée',
        `L’action ${action.reference} a été vérifiée et validée.`,
        correctiveActionId,
      ],
    )

    await connection.execute(
      `
        INSERT INTO audit_logs (
          user_id,
          action_code,
          entity_type,
          entity_id,
          description,
          old_values,
          new_values
        )
        VALUES (
          ?,
          'CORRECTIVE_ACTION_VERIFIED',
          'CORRECTIVE_ACTION',
          ?,
          ?,
          JSON_OBJECT(
            'status',
            'PENDING_VERIFICATION'
          ),
          JSON_OBJECT(
            'status',
            'COMPLETED',
            'verifiedBy',
            ?,
            'progressPercent',
            100
          )
        )
      `,
      [
        verifiedBy,
        correctiveActionId,
        `Vérification de l’action corrective ${action.reference}`,
        verifiedBy,
      ],
    )

    const [remainingRows] =
      await connection.execute<
        RemainingActionRow[]
      >(
        `
          SELECT COUNT(*) AS total
          FROM corrective_actions
          WHERE non_conformity_id = ?
            AND status NOT IN (
              'COMPLETED',
              'CANCELLED'
            )
        `,
        [action.nonConformityId],
      )

    const remainingActions = Number(
      remainingRows[0]?.total ?? 0,
    )

    if (remainingActions === 0) {
      await connection.execute(
        `
          UPDATE non_conformities
          SET status =
            'PENDING_VERIFICATION'
          WHERE id = ?
            AND status IN (
              'OPEN',
              'IN_PROGRESS',
              'PENDING_VERIFICATION'
            )
        `,
        [action.nonConformityId],
      )
    }

    const [verifiedRows] =
      await connection.execute<
        VerifiedActionRow[]
      >(
        `
          SELECT
            action.id,
            action.reference,
            action.status,
            action.progress_percent
              AS progressPercent,
            action.completed_at
              AS completedAt,
            action.verified_at
              AS verifiedAt,
            action.updated_at
              AS updatedAt,

            nc.id AS nonConformityId,
            nc.reference
              AS nonConformityReference,
            nc.status
              AS nonConformityStatus,

            verifier.id AS verifiedById,
            verifier.employee_number
              AS verifiedByEmployeeNumber,
            verifier.first_name
              AS verifiedByFirstName,
            verifier.last_name
              AS verifiedByLastName

          FROM corrective_actions AS action

          INNER JOIN non_conformities AS nc
            ON nc.id =
              action.non_conformity_id

          INNER JOIN users AS verifier
            ON verifier.id =
              action.verified_by

          WHERE action.id = ?
          LIMIT 1
        `,
        [correctiveActionId],
      )

    const verifiedAction = verifiedRows[0]

    if (!verifiedAction) {
      throw new Error(
        'Impossible de relire l’action corrective validée.',
      )
    }

    await connection.commit()

    return {
      id: verifiedAction.id,
      reference:
        verifiedAction.reference,
      status: verifiedAction.status,
      progressPercent:
        verifiedAction.progressPercent,
      completedAt:
        verifiedAction.completedAt,
      verifiedAt:
        verifiedAction.verifiedAt,
      updatedAt:
        verifiedAction.updatedAt,

      nonConformity: {
        id:
          verifiedAction.nonConformityId,
        reference:
          verifiedAction
            .nonConformityReference,
        status:
          verifiedAction
            .nonConformityStatus,
      },

      verifiedBy: {
        id: verifiedAction.verifiedById,
        employeeNumber:
          verifiedAction
            .verifiedByEmployeeNumber,
        firstName:
          verifiedAction
            .verifiedByFirstName,
        lastName:
          verifiedAction
            .verifiedByLastName,
      },
    }
  } catch (error) {
    await connection.rollback()
    throw error
  } finally {
    connection.release()
  }
}