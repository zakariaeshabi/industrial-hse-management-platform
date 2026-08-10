import type { RowDataPacket } from 'mysql2'

import { databasePool } from '../config/database'
import { AppError } from '../middlewares/errorHandler'
import type { UpdateIncidentStatusBody } from '../validators/incident.validator'

type IncidentStatus =
  | 'REPORTED'
  | 'UNDER_INVESTIGATION'
  | 'ACTION_REQUIRED'
  | 'RESOLVED'
  | 'CLOSED'

interface UserAccessRow extends RowDataPacket {
  roleCode: string
}

interface IncidentWorkflowRow
  extends RowDataPacket {
  id: number
  reference: string
  status: IncidentStatus
  reportedById: number
  assignedToId: number | null
  rootCause: string | null
}

interface UpdatedIncidentRow
  extends RowDataPacket {
  id: number
  reference: string
  status: IncidentStatus
  immediateActions: string | null
  rootCause: string | null
  resolvedAt: Date | null
  assignedToId: number | null
  assignedToFirstName: string | null
  assignedToLastName: string | null
  updatedAt: Date
}

const allowedTransitions: Record<
  IncidentStatus,
  IncidentStatus[]
> = {
  REPORTED: [
    'UNDER_INVESTIGATION',
  ],

  UNDER_INVESTIGATION: [
    'ACTION_REQUIRED',
    'RESOLVED',
  ],

  ACTION_REQUIRED: [
    'RESOLVED',
  ],

  RESOLVED: [],

  CLOSED: [],
}

export async function updateIncidentStatus(
  incidentId: number,
  body: UpdateIncidentStatusBody,
  currentUserId: number,
) {
  const connection =
    await databasePool.getConnection()

  try {
    await connection.beginTransaction()

    const [accessRows] =
      await connection.execute<UserAccessRow[]>(
        `
          SELECT
            role.code AS roleCode
          FROM users AS account
          INNER JOIN roles AS role
            ON role.id = account.role_id
          WHERE account.id = ?
            AND account.is_active = 1
          LIMIT 1
        `,
        [currentUserId],
      )

    const access = accessRows[0]

    if (!access) {
      throw new AppError(
        401,
        'Utilisateur authentifié introuvable ou désactivé.',
        'AUTHENTICATION_REQUIRED',
      )
    }

    const [incidentRows] =
      await connection.execute<
        IncidentWorkflowRow[]
      >(
        `
          SELECT
            id,
            reference,
            status,
            reported_by AS reportedById,
            assigned_to AS assignedToId,
            root_cause AS rootCause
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

    if (
      access.roleCode === 'INSPECTOR' &&
      incident.reportedById !== currentUserId &&
      incident.assignedToId !== currentUserId
    ) {
      throw new AppError(
        403,
        'Vous ne pouvez pas modifier cet incident.',
        'INCIDENT_ACCESS_DENIED',
      )
    }

    const possibleStatuses =
      allowedTransitions[incident.status]

    if (!possibleStatuses.includes(body.status)) {
      throw new AppError(
        409,
        `Transition interdite : ${incident.status} vers ${body.status}.`,
        'INVALID_INCIDENT_STATUS_TRANSITION',
      )
    }

    const effectiveRootCause =
      body.rootCause ?? incident.rootCause

    if (
      (
        body.status === 'ACTION_REQUIRED' ||
        body.status === 'RESOLVED'
      ) &&
      !effectiveRootCause
    ) {
      throw new AppError(
        422,
        'La cause racine est obligatoire pour ce statut.',
        'INCIDENT_ROOT_CAUSE_REQUIRED',
      )
    }

    await connection.execute(
      `
        UPDATE incidents
        SET
          status = ?,
          root_cause = COALESCE(?, root_cause),
          immediate_actions =
            COALESCE(?, immediate_actions),
          resolved_at = CASE
            WHEN ? = 'RESOLVED'
              THEN CURRENT_TIMESTAMP
            ELSE resolved_at
          END,
          updated_at = CURRENT_TIMESTAMP
        WHERE id = ?
      `,
      [
        body.status,
        body.rootCause ?? null,
        body.immediateActions ?? null,
        body.status,
        incidentId,
      ],
    )

    const [updatedRows] =
      await connection.execute<
        UpdatedIncidentRow[]
      >(
        `
          SELECT
            incident.id,
            incident.reference,
            incident.status,
            incident.immediate_actions AS immediateActions,
            incident.root_cause AS rootCause,
            incident.resolved_at AS resolvedAt,
            assignee.id AS assignedToId,
            assignee.first_name AS assignedToFirstName,
            assignee.last_name AS assignedToLastName,
            incident.updated_at AS updatedAt
          FROM incidents AS incident
          LEFT JOIN users AS assignee
            ON assignee.id = incident.assigned_to
          WHERE incident.id = ?
          LIMIT 1
        `,
        [incidentId],
      )

    const updatedIncident = updatedRows[0]

    if (!updatedIncident) {
      throw new AppError(
        500,
        'Impossible de récupérer l’incident mis à jour.',
        'INCIDENT_UPDATE_FAILED',
      )
    }

    await connection.commit()

    return {
      id: updatedIncident.id,
      reference: updatedIncident.reference,
      status: updatedIncident.status,
      immediateActions:
        updatedIncident.immediateActions,
      rootCause: updatedIncident.rootCause,
      resolvedAt: updatedIncident.resolvedAt,
      assignedTo:
        updatedIncident.assignedToId === null
          ? null
          : {
              id: updatedIncident.assignedToId,
              firstName:
                updatedIncident.assignedToFirstName,
              lastName:
                updatedIncident.assignedToLastName,
            },
      updatedAt: updatedIncident.updatedAt,
    }
  } catch (error) {
    await connection.rollback()
    throw error
  } finally {
    connection.release()
  }
}