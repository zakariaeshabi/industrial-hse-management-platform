import type { RowDataPacket } from 'mysql2'

import { databasePool } from '../config/database'
import { AppError } from '../middlewares/errorHandler'

type IncidentStatus =
  | 'REPORTED'
  | 'UNDER_INVESTIGATION'
  | 'ACTION_REQUIRED'
  | 'RESOLVED'
  | 'CLOSED'

interface ClosingUserRow extends RowDataPacket {
  id: number
  firstName: string
  lastName: string
}

interface IncidentCloseRow
  extends RowDataPacket {
  id: number
  reference: string
  status: IncidentStatus
  rootCause: string | null
  resolvedAt: Date | null
  updatedAt: Date
}

export async function closeIncident(
  incidentId: number,
  currentUserId: number,
) {
  const connection =
    await databasePool.getConnection()

  try {
    await connection.beginTransaction()

    const [userRows] =
      await connection.execute<
        ClosingUserRow[]
      >(
        `
          SELECT
            id,
            first_name AS firstName,
            last_name AS lastName
          FROM users
          WHERE id = ?
            AND is_active = 1
          LIMIT 1
        `,
        [currentUserId],
      )

    const closingUser = userRows[0]

    if (!closingUser) {
      throw new AppError(
        401,
        'Utilisateur authentifié introuvable ou désactivé.',
        'AUTHENTICATION_REQUIRED',
      )
    }

    const [incidentRows] =
      await connection.execute<
        IncidentCloseRow[]
      >(
        `
          SELECT
            id,
            reference,
            status,
            root_cause AS rootCause,
            resolved_at AS resolvedAt,
            updated_at AS updatedAt
          FROM incidents
          WHERE id = ?
          LIMIT 1
          FOR UPDATE
        `,
        [incidentId],
      )

    const incident = incidentRows[0]

    if (!incident) {
      throw new AppError(
        404,
        'Incident introuvable.',
        'INCIDENT_NOT_FOUND',
      )
    }

    if (incident.status === 'CLOSED') {
      throw new AppError(
        409,
        'Cet incident est déjà clôturé.',
        'INCIDENT_ALREADY_CLOSED',
      )
    }

    if (incident.status !== 'RESOLVED') {
      throw new AppError(
        409,
        'Seul un incident résolu peut être clôturé.',
        'INCIDENT_NOT_RESOLVED',
      )
    }

    await connection.execute(
      `
        UPDATE incidents
        SET
          status = 'CLOSED',
          updated_at = CURRENT_TIMESTAMP
        WHERE id = ?
      `,
      [incidentId],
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
          'INCIDENT_CLOSED',
          'incident',
          ?,
          ?,
          JSON_OBJECT('status', ?),
          JSON_OBJECT('status', 'CLOSED')
        )
      `,
      [
        currentUserId,
        incidentId,
        `Clôture de l’incident ${incident.reference}`,
        incident.status,
      ],
    )

    const [updatedRows] =
      await connection.execute<
        IncidentCloseRow[]
      >(
        `
          SELECT
            id,
            reference,
            status,
            root_cause AS rootCause,
            resolved_at AS resolvedAt,
            updated_at AS updatedAt
          FROM incidents
          WHERE id = ?
          LIMIT 1
        `,
        [incidentId],
      )

    const closedIncident = updatedRows[0]

    if (!closedIncident) {
      throw new AppError(
        500,
        'Impossible de récupérer l’incident clôturé.',
        'INCIDENT_CLOSURE_FAILED',
      )
    }

    await connection.commit()

    return {
      id: closedIncident.id,
      reference: closedIncident.reference,
      status: closedIncident.status,
      rootCause: closedIncident.rootCause,
      resolvedAt: closedIncident.resolvedAt,
      closedBy: {
        id: closingUser.id,
        firstName: closingUser.firstName,
        lastName: closingUser.lastName,
      },
      updatedAt: closedIncident.updatedAt,
    }
  } catch (error) {
    await connection.rollback()
    throw error
  } finally {
    connection.release()
  }
}