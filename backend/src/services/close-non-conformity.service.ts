import type { RowDataPacket } from 'mysql2'

import { databasePool } from '../config/database'
import { AppError } from '../middlewares/errorHandler'
import type {
  CloseNonConformityBody,
} from '../validators/non-conformity.validator'

interface ActiveUserRow extends RowDataPacket {
  id: number
}

interface NonConformityRow
  extends RowDataPacket {
  id: number
  reference: string
  status: string
  detectedById: number
  assignedToId: number | null
}

interface ActionCountRow
  extends RowDataPacket {
  total: number | string
  incomplete: number | string | null
}

interface ClosedNonConformityRow
  extends RowDataPacket {
  id: number
  reference: string
  title: string
  severity: string
  riskLevel: string
  status: string
  rootCause: string
  closureComment: string
  closedAt: Date | string
  updatedAt: Date | string

  closedById: number
  closedByEmployeeNumber: string
  closedByFirstName: string
  closedByLastName: string
}

export async function closeNonConformity(
  nonConformityId: number,
  input: CloseNonConformityBody,
  closedBy: number,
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
        [closedBy],
      )

    if (!userRows[0]) {
      throw new AppError(
        401,
        'Authentification requise.',
        'AUTHENTICATION_REQUIRED',
      )
    }

    const [nonConformityRows] =
      await connection.execute<
        NonConformityRow[]
      >(
        `
          SELECT
            id,
            reference,
            status,
            detected_by AS detectedById,
            assigned_to AS assignedToId
          FROM non_conformities
          WHERE id = ?
          LIMIT 1
          FOR UPDATE
        `,
        [nonConformityId],
      )

    const nonConformity =
      nonConformityRows[0]

    if (!nonConformity) {
      throw new AppError(
        404,
        'Non-conformité introuvable.',
        'NON_CONFORMITY_NOT_FOUND',
      )
    }

    if (
      nonConformity.status !==
      'PENDING_VERIFICATION'
    ) {
      throw new AppError(
        409,
        'Cette non-conformité n’est pas prête pour la clôture.',
        'NON_CONFORMITY_NOT_READY',
      )
    }

    const [actionCountRows] =
      await connection.execute<
        ActionCountRow[]
      >(
        `
          SELECT
            COUNT(*) AS total,
            SUM(
              CASE
                WHEN status NOT IN (
                  'COMPLETED',
                  'CANCELLED'
                )
                  THEN 1
                ELSE 0
              END
            ) AS incomplete
          FROM corrective_actions
          WHERE non_conformity_id = ?
        `,
        [nonConformityId],
      )

    const totalActions = Number(
      actionCountRows[0]?.total ?? 0,
    )

    const incompleteActions = Number(
      actionCountRows[0]?.incomplete ?? 0,
    )

    if (totalActions === 0) {
      throw new AppError(
        409,
        'Une action corrective est obligatoire avant la clôture.',
        'CORRECTIVE_ACTION_REQUIRED',
      )
    }

    if (incompleteActions > 0) {
      throw new AppError(
        409,
        'Toutes les actions correctives doivent être terminées avant la clôture.',
        'CORRECTIVE_ACTIONS_INCOMPLETE',
      )
    }

    await connection.execute(
      `
        UPDATE non_conformities
        SET
          status = 'CLOSED',
          root_cause = ?,
          closure_comment = ?,
          closed_by = ?,
          closed_at = CURRENT_TIMESTAMP
        WHERE id = ?
      `,
      [
        input.rootCause,
        input.closureComment,
        closedBy,
        nonConformityId,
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
          'NON_CONFORMITY_CLOSED',
          'NON_CONFORMITY',
          ?,
          ?,
          JSON_OBJECT(
            'status',
            ?
          ),
          JSON_OBJECT(
            'status',
            'CLOSED',
            'rootCause',
            ?,
            'closureComment',
            ?,
            'closedBy',
            ?
          )
        )
      `,
      [
        closedBy,
        nonConformityId,
        `Clôture de la non-conformité ${nonConformity.reference}`,
        nonConformity.status,
        input.rootCause,
        input.closureComment,
        closedBy,
      ],
    )

    const notificationUsers = new Set<number>()

    notificationUsers.add(
      nonConformity.detectedById,
    )

    if (nonConformity.assignedToId) {
      notificationUsers.add(
        nonConformity.assignedToId,
      )
    }

    notificationUsers.delete(closedBy)

    for (const userId of notificationUsers) {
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
            'NON_CONFORMITY',
            ?,
            ?,
            'NON_CONFORMITY',
            ?
          )
        `,
        [
          userId,
          'Non-conformité clôturée',
          `La non-conformité ${nonConformity.reference} a été clôturée.`,
          nonConformityId,
        ],
      )
    }

    const [closedRows] =
      await connection.execute<
        ClosedNonConformityRow[]
      >(
        `
          SELECT
            nc.id,
            nc.reference,
            nc.title,
            nc.severity,
            nc.risk_level AS riskLevel,
            nc.status,
            nc.root_cause AS rootCause,
            nc.closure_comment
              AS closureComment,
            nc.closed_at AS closedAt,
            nc.updated_at AS updatedAt,

            closer.id AS closedById,
            closer.employee_number
              AS closedByEmployeeNumber,
            closer.first_name
              AS closedByFirstName,
            closer.last_name
              AS closedByLastName

          FROM non_conformities AS nc

          INNER JOIN users AS closer
            ON closer.id = nc.closed_by

          WHERE nc.id = ?
          LIMIT 1
        `,
        [nonConformityId],
      )

    const closedNonConformity =
      closedRows[0]

    if (!closedNonConformity) {
      throw new Error(
        'Impossible de relire la non-conformité clôturée.',
      )
    }

    await connection.commit()

    return {
      id: closedNonConformity.id,
      reference:
        closedNonConformity.reference,
      title: closedNonConformity.title,
      severity:
        closedNonConformity.severity,
      riskLevel:
        closedNonConformity.riskLevel,
      status: closedNonConformity.status,
      rootCause:
        closedNonConformity.rootCause,
      closureComment:
        closedNonConformity
          .closureComment,
      closedAt:
        closedNonConformity.closedAt,
      updatedAt:
        closedNonConformity.updatedAt,

      closedBy: {
        id: closedNonConformity.closedById,
        employeeNumber:
          closedNonConformity
            .closedByEmployeeNumber,
        firstName:
          closedNonConformity
            .closedByFirstName,
        lastName:
          closedNonConformity
            .closedByLastName,
      },
    }
  } catch (error) {
    await connection.rollback()
    throw error
  } finally {
    connection.release()
  }
}