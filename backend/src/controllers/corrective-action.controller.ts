import type {
  NextFunction,
  Request,
  Response,
} from 'express'

import { AppError } from '../middlewares/errorHandler'
import { createCorrectiveAction } from '../services/create-corrective-action.service'
import { getCorrectiveActionDetail } from '../services/corrective-action-detail.service'
import { listCorrectiveActions } from '../services/corrective-action.service'
import { updateCorrectiveActionProgress } from '../services/update-corrective-action-progress.service'
import { verifyCorrectiveAction } from '../services/verify-corrective-action.service'
import type {
  CorrectiveActionIdParams,
  CreateCorrectiveActionBody,
  ListCorrectiveActionsQuery,
  UpdateCorrectiveActionProgressBody,
} from '../validators/corrective-action.validator'

export async function listCorrectiveActionsController(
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
        .validatedQuery as ListCorrectiveActionsQuery

    const result = await listCorrectiveActions(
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

export async function getCorrectiveActionDetailController(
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
        .validatedParams as CorrectiveActionIdParams

    const correctiveAction =
      await getCorrectiveActionDetail(
        params.correctiveActionId,
        currentUserId,
      )

    response.status(200).json({
      success: true,
      data: {
        correctiveAction,
      },
    })
  } catch (error) {
    next(error)
  }
}

export async function updateCorrectiveActionProgressController(
  request: Request<
    Record<string, string>,
    unknown,
    UpdateCorrectiveActionProgressBody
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
      response.locals
        .validatedParams as CorrectiveActionIdParams

    const correctiveAction =
      await updateCorrectiveActionProgress(
        params.correctiveActionId,
        request.body,
        currentUserId,
      )

    response.status(200).json({
      success: true,
      message:
        'Progression mise à jour avec succès.',
      data: {
        correctiveAction,
      },
    })
  } catch (error) {
    next(error)
  }
}

export async function verifyCorrectiveActionController(
  request: Request,
  response: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const verifiedBy = request.auth?.userId

    if (!verifiedBy) {
      throw new AppError(
        401,
        'Authentification requise.',
        'AUTHENTICATION_REQUIRED',
      )
    }

    const params =
      response.locals
        .validatedParams as CorrectiveActionIdParams

    const correctiveAction =
      await verifyCorrectiveAction(
        params.correctiveActionId,
        verifiedBy,
      )

    response.status(200).json({
      success: true,
      message:
        'Action corrective vérifiée avec succès.',
      data: {
        correctiveAction,
      },
    })
  } catch (error) {
    next(error)
  }
}

export async function createCorrectiveActionController(
  request: Request<
    Record<string, never>,
    unknown,
    CreateCorrectiveActionBody
  >,
  response: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const createdBy = request.auth?.userId

    if (!createdBy) {
      throw new AppError(
        401,
        'Authentification requise.',
        'AUTHENTICATION_REQUIRED',
      )
    }

    const correctiveAction =
      await createCorrectiveAction(
        request.body,
        createdBy,
      )

    response.status(201).json({
      success: true,
      message:
        'Action corrective créée avec succès.',
      data: {
        correctiveAction,
      },
    })
  } catch (error) {
    next(error)
  }
}