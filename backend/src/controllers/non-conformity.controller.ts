import type {
  NextFunction,
  Request,
  Response,
} from 'express'

import { AppError } from '../middlewares/errorHandler'
import { closeNonConformity } from '../services/close-non-conformity.service'
import { createNonConformity } from '../services/create-non-conformity.service'
import { getNonConformityDetail } from '../services/non-conformity-detail.service'
import { listNonConformities } from '../services/non-conformity.service'
import type {
  CloseNonConformityBody,
  CreateNonConformityBody,
  ListNonConformitiesQuery,
  NonConformityIdParams,
} from '../validators/non-conformity.validator'

export async function listNonConformitiesController(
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
      response.locals
        .validatedQuery as ListNonConformitiesQuery

    const result = await listNonConformities(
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

export async function getNonConformityDetailController(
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
      response.locals
        .validatedParams as NonConformityIdParams

    const nonConformity =
      await getNonConformityDetail(
        params.nonConformityId,
        currentUserId,
      )

    response.status(200).json({
      success: true,
      data: {
        nonConformity,
      },
    })
  } catch (error) {
    next(error)
  }
}

export async function closeNonConformityController(
  request: Request<
    Record<string, string>,
    unknown,
    CloseNonConformityBody
  >,
  response: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const closedBy = request.auth?.userId

    if (!closedBy) {
      throw new AppError(
        401,
        'Authentification requise.',
        'AUTHENTICATION_REQUIRED',
      )
    }

    const params =
      response.locals
        .validatedParams as NonConformityIdParams

    const nonConformity =
      await closeNonConformity(
        params.nonConformityId,
        request.body,
        closedBy,
      )

    response.status(200).json({
      success: true,
      message:
        'Non-conformité clôturée avec succès.',
      data: {
        nonConformity,
      },
    })
  } catch (error) {
    next(error)
  }
}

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