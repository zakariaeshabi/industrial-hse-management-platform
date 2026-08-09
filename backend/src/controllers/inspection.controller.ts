import type {
  NextFunction,
  Request,
  Response,
} from 'express'

import { AppError } from '../middlewares/errorHandler'
import { createInspection } from '../services/create-inspection.service'
import type { CreateInspectionBody } from '../validators/inspection.validator'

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