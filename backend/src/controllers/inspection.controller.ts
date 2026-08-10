import type {
  NextFunction,
  Request,
  Response,
} from 'express'
import { cancelInspection } from '../services/cancel-inspection.service'
import { getInspectionDetail } from '../services/inspection-detail.service'
import { AppError } from '../middlewares/errorHandler'
import { completeInspection } from '../services/complete-inspection.service'
import { createInspection } from '../services/create-inspection.service'
import { listInspections } from '../services/inspection.service'
import { saveInspectionAnswer } from '../services/save-inspection-answer.service'
import { startInspection } from '../services/start-inspection.service'
import type {
  CancelInspectionBody,
  CompleteInspectionBody,
  CreateInspectionBody,
  InspectionAnswerParams,
  InspectionIdParams,
  ListInspectionsQuery,
  SaveInspectionAnswerBody,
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
export async function getInspectionDetailController(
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

    const inspection = await getInspectionDetail(
      params.inspectionId,
      currentUserId,
    )

    response.status(200).json({
      success: true,
      data: {
        inspection,
      },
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

export async function saveInspectionAnswerController(
  request: Request<
    Record<string, string>,
    unknown,
    SaveInspectionAnswerBody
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
      response.locals.validatedParams as InspectionAnswerParams

    const answer = await saveInspectionAnswer(
      params.inspectionId,
      params.questionId,
      request.body,
      currentUserId,
    )

    response.status(200).json({
      success: true,
      message: 'Réponse enregistrée avec succès.',
      data: {
        answer,
      },
    })
  } catch (error) {
    next(error)
  }
}
export async function cancelInspectionController(
  request: Request<
    Record<string, string>,
    unknown,
    CancelInspectionBody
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
      response.locals.validatedParams as InspectionIdParams

    const inspection = await cancelInspection(
      params.inspectionId,
      request.body.cancellationReason,
    )

    response.status(200).json({
      success: true,
      message: 'Inspection annulée avec succès.',
      data: {
        inspection,
      },
    })
  } catch (error) {
    next(error)
  }
}
export async function completeInspectionController(
  request: Request<
    Record<string, string>,
    unknown,
    CompleteInspectionBody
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
      response.locals.validatedParams as InspectionIdParams

    const inspection = await completeInspection(
      params.inspectionId,
      request.body,
      currentUserId,
    )

    response.status(200).json({
      success: true,
      message: 'Inspection finalisée avec succès.',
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