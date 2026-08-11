import type { RowDataPacket } from 'mysql2'

import { databasePool } from '../config/database'
import { AppError } from '../middlewares/errorHandler'
import type {
  UpdateCorrectiveActionProgressBody,
} from '../validators/corrective-action.validator'

interface CurrentUserRow extends RowDataPacket {
  roleCode: string
}

interface CorrectiveActionRow
  extends RowDataPacket {
  id: number
  reference: string
  nonConformityId: number
  responsibleId: number
  createdById: number
  status: string
  progressPercent: number
}

interface RemainingActionRow
  extends RowDataPacket {
  total: number
}

interface UpdatedActionRow
  extends RowDataPacket {
  id: number
  reference: string
  status: string
  progressPercent: number
  completionNotes: string | null
  completedAt: Date | string | null
  updatedAt: Date | string

  nonConformityId: number
  nonConformityReference: string
  nonConformityStatus: string

  responsibleId: number
  responsibleEmployeeNumber: string
  responsibleFirstName: string
  responsibleLastName: string
}

export async function updateCorrectiveActionProgress(
  correctiveActionId: number,
  input: UpdateCorrectiveActionProgressBody,
  currentUserId: number,
): Promise<Record<string, unknown>> {
  const connection =
    await databasePool.getConnection()

  try {
    await connection.beginTransaction()

    const [currentUserRows] =
      await connection.execute<CurrentUserRow[]>(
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
            created_by AS createdById,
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

    const currentAction = actionRows[0]

    if (!currentAction) {
      throw new AppError(
        404,
        'Action corrective introuvable.',
        'CORRECTIVE_ACTION_NOT_FOUND',
      )
    }

    if (
      currentUser.roleCode === 'INSPECTOR' &&
      currentAction.responsibleId !==
        currentUserId
    ) {
      throw new AppError(
        403,
        'Vous ne pouvez modifier que les actions qui vous sont affectées.',
        'CORRECTIVE_ACTION_ACCESS_DENIED',
      )
    }

    if (
      ![
        'PLANNED',
        'IN_PROGRESS',
      ].includes(currentAction.status)
    ) {
      throw new AppError(
        409,
        'Cette action corrective ne peut plus être modifiée.',
        'CORRECTIVE_ACTION_NOT_EDITABLE',
      )
    }

    if (
      input.progressPercent <
      currentAction.progressPercent
    ) {
      throw new AppError(
        409,
        'La progression ne peut pas être diminuée.',
        'CORRECTIVE_ACTION_PROGRESS_DECREASE',
      )
    }

    const nextStatus =
      input.progressPercent === 100
        ? 'PENDING_VERIFICATION'
        : 'IN_PROGRESS'

    const completionNotes =
      input.completionNotes?.trim() || null

    await connection.execute(
      `
        UPDATE corrective_actions
        SET
          progress_percent = ?,
          status = ?,
          completion_notes =
            CASE
              WHEN ? IS NULL
                THEN completion_notes
              ELSE ?
            END,
          completed_at =
            CASE
              WHEN ? = 100
                THEN CURRENT_TIMESTAMP
              ELSE NULL
            END
        WHERE id = ?
      `,
      [
        input.progressPercent,
        nextStatus,
        completionNotes,
        completionNotes,
        input.progressPercent,
        correctiveActionId,
      ],
    )

    if (nextStatus === 'IN_PROGRESS') {
      await connection.execute(
        `
          UPDATE non_conformities
          SET status = 'IN_PROGRESS'
          WHERE id = ?
            AND status = 'OPEN'
        `,
        [currentAction.nonConformityId],
      )
    }

    if (
      nextStatus ===
      'PENDING_VERIFICATION'
    ) {
      const [remainingRows] =
        await connection.execute<
          RemainingActionRow[]
        >(
          `
            SELECT COUNT(*) AS total
            FROM corrective_actions
            WHERE non_conformity_id = ?
              AND status NOT IN (
                'PENDING_VERIFICATION',
                'COMPLETED',
                'CANCELLED'
              )
          `,
          [currentAction.nonConformityId],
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
              AND status =
                'IN_PROGRESS'
          `,
          [
            currentAction
              .nonConformityId,
          ],
        )
      }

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
          currentAction.createdById,
          'Action corrective à vérifier',
          `L’action ${currentAction.reference} est terminée et attend une vérification.`,
          correctiveActionId,
        ],
      )
    }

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
          'CORRECTIVE_ACTION_PROGRESS_UPDATED',
          'CORRECTIVE_ACTION',
          ?,
          ?,
          JSON_OBJECT(
            'status',
            ?,
            'progressPercent',
            ?
          ),
          JSON_OBJECT(
            'status',
            ?,
            'progressPercent',
            ?
          )
        )
      `,
      [
        currentUserId,
        correctiveActionId,
        `Mise à jour de la progression de l’action ${currentAction.reference}`,
        currentAction.status,
        currentAction.progressPercent,
        nextStatus,
        input.progressPercent,
      ],
    )

    const [updatedRows] =
      await connection.execute<
        UpdatedActionRow[]
      >(
        `
          SELECT
            action.id,
            action.reference,
            action.status,
            action.progress_percent
              AS progressPercent,
            action.completion_notes
              AS completionNotes,
            action.completed_at
              AS completedAt,
            action.updated_at AS updatedAt,

            nc.id AS nonConformityId,
            nc.reference
              AS nonConformityReference,
            nc.status
              AS nonConformityStatus,

            responsible.id
              AS responsibleId,
            responsible.employee_number
              AS responsibleEmployeeNumber,
            responsible.first_name
              AS responsibleFirstName,
            responsible.last_name
              AS responsibleLastName

          FROM corrective_actions AS action

          INNER JOIN non_conformities AS nc
            ON nc.id =
              action.non_conformity_id

          INNER JOIN users AS responsible
            ON responsible.id =
              action.responsible_id

          WHERE action.id = ?
          LIMIT 1
        `,
        [correctiveActionId],
      )

    const updatedAction = updatedRows[0]

    if (!updatedAction) {
      throw new Error(
        'Impossible de relire l’action corrective.',
      )
    }

    await connection.commit()

    return {
      id: updatedAction.id,
      reference: updatedAction.reference,
      status: updatedAction.status,
      progressPercent:
        updatedAction.progressPercent,
      completionNotes:
        updatedAction.completionNotes,
      completedAt:
        updatedAction.completedAt,
      updatedAt: updatedAction.updatedAt,

      nonConformity: {
        id:
          updatedAction.nonConformityId,
        reference:
          updatedAction
            .nonConformityReference,
        status:
          updatedAction
            .nonConformityStatus,
      },

      responsible: {
        id: updatedAction.responsibleId,
        employeeNumber:
          updatedAction
            .responsibleEmployeeNumber,
        firstName:
          updatedAction
            .responsibleFirstName,
        lastName:
          updatedAction
            .responsibleLastName,
      },
    }
  } catch (error) {
    await connection.rollback()
    throw error
  } finally {
    connection.release()
  }
}