import type {
  NextFunction,
  Request,
  Response,
} from 'express'
import { closeIncident } from '../services/close-incident.service'
import { updateIncidentStatus } from '../services/update-incident-status.service'
import { AppError } from '../middlewares/errorHandler'
import { createIncident } from '../services/create-incident.service'
import { getIncidentDetail } from '../services/incident-detail.service'
import { listIncidents } from '../services/incident.service'

import type {
  CreateIncidentBody,
  IncidentIdParams,
  ListIncidentsQuery,
  UpdateIncidentStatusBody,

} from '../validators/incident.validator'

export async function listIncidentsController(
  request: Request,
  response: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const currentUserId = request.auth?.userId

    if (!currentUserId) {
      throw new AppError(
        401,
        'Authentification requise.',
        'AUTHENTICATION_REQUIRED',
      )
    }

    const filters =
      response.locals.validatedQuery as ListIncidentsQuery

    const result = await listIncidents(
      filters,
      currentUserId,
    )

    response.status(200).json({
      success: true,
      data: result,
    })
  } catch (error) {
    next(error)
  }
}

export async function getIncidentDetailController(
  request: Request,
  response: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const currentUserId = request.auth?.userId

    if (!currentUserId) {
      throw new AppError(
        401,
        'Authentification requise.',
        'AUTHENTICATION_REQUIRED',
      )
    }

    const params =
      response.locals.validatedParams as IncidentIdParams

    const incident = await getIncidentDetail(
      params.incidentId,
      currentUserId,
    )

    response.status(200).json({
      success: true,
      data: {
        incident,
      },
    })
  } catch (error) {
    next(error)
  }
}
export async function updateIncidentStatusController(
  request: Request<
    Record<string, string>,
    unknown,
    UpdateIncidentStatusBody
  >,
  response: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const currentUserId = request.auth?.userId

    if (!currentUserId) {
      throw new AppError(
        401,
        'Authentification requise.',
        'AUTHENTICATION_REQUIRED',
      )
    }

    const params =
      response.locals.validatedParams as IncidentIdParams

    const incident = await updateIncidentStatus(
      params.incidentId,
      request.body,
      currentUserId,
    )

    response.status(200).json({
      success: true,
      message:
        'Statut de l’incident mis à jour avec succès.',
      data: {
        incident,
      },
    })
  } catch (error) {
    next(error)
  }
}
export async function closeIncidentController(
  request: Request,
  response: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const currentUserId = request.auth?.userId

    if (!currentUserId) {
      throw new AppError(
        401,
        'Authentification requise.',
        'AUTHENTICATION_REQUIRED',
      )
    }

    const params =
      response.locals.validatedParams as IncidentIdParams

    const incident = await closeIncident(
      params.incidentId,
      currentUserId,
    )

    response.status(200).json({
      success: true,
      message:
        'Incident clôturé avec succès.',
      data: {
        incident,
      },
    })
  } catch (error) {
    next(error)
  }
}
export async function createIncidentController(
  request: Request<
    Record<string, never>,
    unknown,
    CreateIncidentBody
  >,
  response: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const reportedBy = request.auth?.userId

    if (!reportedBy) {
      throw new AppError(
        401,
        'Authentification requise.',
        'AUTHENTICATION_REQUIRED',
      )
    }

    const incident = await createIncident(
      request.body,
      reportedBy,
    )

    response.status(201).json({
      success: true,
      message:
        'Incident déclaré avec succès.',
      data: {
        incident,
      },
    })
  } catch (error) {
    next(error)
  }
}