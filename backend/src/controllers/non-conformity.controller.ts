import type {
  NextFunction,
  Request,
  Response,
} from 'express'

import { AppError } from '../middlewares/errorHandler'
import { createNonConformity } from '../services/create-non-conformity.service'
import type { CreateNonConformityBody } from '../validators/non-conformity.validator'

export async function createNonConformityController(
  request: Request<
    Record<string, never>,
    unknown,
    CreateNonConformityBody
  >,
  response: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const detectedBy = request.auth?.userId

    if (!detectedBy) {
      throw new AppError(
        401,
        'Authentification requise.',
        'AUTHENTICATION_REQUIRED',
      )
    }

    const nonConformity =
      await createNonConformity(
        request.body,
        detectedBy,
      )

    response.status(201).json({
      success: true,
      message:
        'Non-conformité créée avec succès.',
      data: {
        nonConformity,
      },
    })
  } catch (error) {
    next(error)
  }
}