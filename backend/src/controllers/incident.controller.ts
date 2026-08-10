import type {
  NextFunction,
  Request,
  Response,
} from 'express'

import { AppError } from '../middlewares/errorHandler'
import { createIncident } from '../services/create-incident.service'
import { getIncidentDetail } from '../services/incident-detail.service'
import { listIncidents } from '../services/incident.service'
import type {
  CreateIncidentBody,
  IncidentIdParams,
  ListIncidentsQuery,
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