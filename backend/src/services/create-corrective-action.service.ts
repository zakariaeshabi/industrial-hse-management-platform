import type {
  ResultSetHeader,
  RowDataPacket,
} from 'mysql2'

import { databasePool } from '../config/database'
import { AppError } from '../middlewares/errorHandler'
import type {
  CreateCorrectiveActionBody,
} from '../validators/corrective-action.validator'

interface ExistingReferenceRow extends RowDataPacket {
  id: number
}

interface NonConformityRow extends RowDataPacket {
  id: number
  reference: string
  status: string
}

interface ResponsibleRow extends RowDataPacket {
  id: number
  employeeNumber: string
  firstName: string
  lastName: string
  email: string
}

interface CreatedCorrectiveActionRow
  extends RowDataPacket {
  id: number
  reference: string
  title: string
  description: string
  priority: string
  dueDate: Date | string
  status: string
  progressPercent: number
  createdAt: Date | string
  updatedAt: Date | string

  nonConformityId: number
  nonConformityReference: string
  nonConformityStatus: string

  responsibleId: number
  responsibleEmployeeNumber: string
  responsibleFirstName: string
  responsibleLastName: string
  responsibleEmail: string
}

function isDuplicateEntry(error: unknown): boolean {
  return (
    typeof error === 'object' &&
    error !== null &&
    'code' in error &&
    (error as { code?: string }).code ===
      'ER_DUP_ENTRY'
  )
}

export async function createCorrectiveAction(
  input: CreateCorrectiveActionBody,
  createdBy: number,
): Promise<Record<string, unknown>> {
  const connection =
    await databasePool.getConnection()

  try {
    await connection.beginTransaction()

    const [existingRows] =
      await connection.execute<
        ExistingReferenceRow[]
      >(
        `
          SELECT id
          FROM corrective_actions
          WHERE reference = ?
          LIMIT 1
        `,
        [input.reference],
      )

    if (existingRows[0]) {
      throw new AppError(
        409,
        'Cette référence d’action corrective existe déjà.',
        'CORRECTIVE_ACTION_REFERENCE_EXISTS',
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
            status
          FROM non_conformities
          WHERE id = ?
          LIMIT 1
          FOR UPDATE
        `,
        [input.nonConformityId],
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
      ![
        'OPEN',
        'IN_PROGRESS',
      ].includes(nonConformity.status)
    ) {
      throw new AppError(
        409,
        'Cette non-conformité ne permet plus la création d’une action corrective.',
        'NON_CONFORMITY_NOT_ACTIONABLE',
      )
    }

    const [responsibleRows] =
      await connection.execute<ResponsibleRow[]>(
        `
          SELECT
            id,
            employee_number AS employeeNumber,
            first_name AS firstName,
            last_name AS lastName,
            email
          FROM users
          WHERE id = ?
            AND is_active = 1
          LIMIT 1
        `,
        [input.responsibleId],
      )

    const responsible = responsibleRows[0]

    if (!responsible) {
      throw new AppError(
        404,
        'Le responsable sélectionné est introuvable ou inactif.',
        'RESPONSIBLE_USER_NOT_FOUND',
      )
    }

    const [insertResult] =
      await connection.execute<ResultSetHeader>(
        `
          INSERT INTO corrective_actions (
            reference,
            non_conformity_id,
            title,
            description,
            priority,
            responsible_id,
            due_date,
            status,
            progress_percent,
            created_by
          )
          VALUES (
            ?,
            ?,
            ?,
            ?,
            ?,
            ?,
            ?,
            'PLANNED',
            0,
            ?
          )
        `,
        [
          input.reference,
          input.nonConformityId,
          input.title,
          input.description,
          input.priority,
          input.responsibleId,
          input.dueDate,
          createdBy,
        ],
      )

    const correctiveActionId =
      insertResult.insertId

    await connection.execute(
      `
        UPDATE non_conformities
        SET status = 'IN_PROGRESS'
        WHERE id = ?
          AND status = 'OPEN'
      `,
      [input.nonConformityId],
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
          'ACTION_DUE',
          ?,
          ?,
          'CORRECTIVE_ACTION',
          ?
        )
      `,
      [
        input.responsibleId,
        'Nouvelle action corrective',
        `L’action ${input.reference} vous a été affectée.`,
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
          new_values
        )
        VALUES (
          ?,
          'CORRECTIVE_ACTION_CREATED',
          'CORRECTIVE_ACTION',
          ?,
          ?,
          JSON_OBJECT(
            'reference',
            ?,
            'nonConformityId',
            ?,
            'responsibleId',
            ?,
            'priority',
            ?,
            'dueDate',
            ?
          )
        )
      `,
      [
        createdBy,
        correctiveActionId,
        `Création de l’action corrective ${input.reference}`,
        input.reference,
        input.nonConformityId,
        input.responsibleId,
        input.priority,
        input.dueDate,
      ],
    )

    const [createdRows] =
      await connection.execute<
        CreatedCorrectiveActionRow[]
      >(
        `
          SELECT
            action.id,
            action.reference,
            action.title,
            action.description,
            action.priority,
            action.due_date AS dueDate,
            action.status,
            action.progress_percent
              AS progressPercent,
            action.created_at AS createdAt,
            action.updated_at AS updatedAt,

            nc.id AS nonConformityId,
            nc.reference
              AS nonConformityReference,
            nc.status AS nonConformityStatus,

            responsible.id AS responsibleId,
            responsible.employee_number
              AS responsibleEmployeeNumber,
            responsible.first_name
              AS responsibleFirstName,
            responsible.last_name
              AS responsibleLastName,
            responsible.email
              AS responsibleEmail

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

    const action = createdRows[0]

    if (!action) {
      throw new Error(
        'Impossible de relire l’action corrective créée.',
      )
    }

    await connection.commit()

    return {
      id: action.id,
      reference: action.reference,
      title: action.title,
      description: action.description,
      priority: action.priority,
      dueDate: action.dueDate,
      status: action.status,
      progressPercent: action.progressPercent,
      createdAt: action.createdAt,
      updatedAt: action.updatedAt,
      createdBy,

      nonConformity: {
        id: action.nonConformityId,
        reference:
          action.nonConformityReference,
        status: action.nonConformityStatus,
      },

      responsible: {
        id: action.responsibleId,
        employeeNumber:
          action.responsibleEmployeeNumber,
        firstName:
          action.responsibleFirstName,
        lastName:
          action.responsibleLastName,
        email: action.responsibleEmail,
      },
    }
  } catch (error) {
    await connection.rollback()

    if (isDuplicateEntry(error)) {
      throw new AppError(
        409,
        'Cette référence d’action corrective existe déjà.',
        'CORRECTIVE_ACTION_REFERENCE_EXISTS',
      )
    }

    throw error
  } finally {
    connection.release()
  }
}