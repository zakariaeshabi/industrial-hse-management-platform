import type {
  NextFunction,
  Request,
  Response,
} from 'express'

import { AppError } from '../middlewares/errorHandler'
import { createIncident } from '../services/create-incident.service'
import type { CreateIncidentBody } from '../validators/incident.validator'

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