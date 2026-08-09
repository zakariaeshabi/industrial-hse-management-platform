import type {
  NextFunction,
  Request,
  Response,
} from 'express'

import { AppError } from '../middlewares/errorHandler'
import { createInspection } from '../services/create-inspection.service'
import { listInspections } from '../services/inspection.service'
import { startInspection } from '../services/start-inspection.service'
import type {
  CreateInspectionBody,
  InspectionIdParams,
  ListInspectionsQuery,
} from '../validators/inspection.validator'

export async function listInspectionsController(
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
      response.locals.validatedQuery as ListInspectionsQuery

    const result = await listInspections(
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

export async function startInspectionController(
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
      response.locals.validatedParams as InspectionIdParams

    const inspection = await startInspection(
      params.inspectionId,
      currentUserId,
    )

    response.status(200).json({
      success: true,
      message: 'Inspection démarrée avec succès.',
      data: {
        inspection,
      },
    })
  } catch (error) {
    next(error)
  }
}

export async function createInspectionController(
  request: Request<
    Record<string, never>,
    unknown,
    CreateInspectionBody
  >,
  response: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const plannedBy = request.auth?.userId

    if (!plannedBy) {
      throw new AppError(
        401,
        'Authentification requise.',
        'AUTHENTICATION_REQUIRED',
      )
    }

    const inspection = await createInspection(
      request.body,
      plannedBy,
    )

    response.status(201).json({
      success: true,
      message: 'Inspection planifiée avec succès.',
      data: {
        inspection,
      },
    })
  } catch (error) {
    next(error)
  }
}