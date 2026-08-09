import type {
  NextFunction,
  Request,
  Response,
} from 'express'
import { archiveChecklist } from '../services/archive-checklist.service'
import { AppError } from '../middlewares/errorHandler'
import { listChecklistCategories } from '../services/checklist-category.service'
import { getChecklistDetail } from '../services/checklist-detail.service'
import { listChecklists } from '../services/checklist.service'
import { createChecklist } from '../services/create-checklist.service'
import { publishChecklist } from '../services/publish-checklist.service'
import type {
  ChecklistIdParams,
  CreateChecklistBody,
  ListChecklistsQuery,
} from '../validators/checklist.validator'

export async function listChecklistCategoriesController(
  _request: Request,
  response: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const categories =
      await listChecklistCategories()

    response.status(200).json({
      success: true,
      data: {
        categories,
      },
    })
  } catch (error) {
    next(error)
  }
}

export async function listChecklistsController(
  _request: Request,
  response: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const filters =
      response.locals.validatedQuery as ListChecklistsQuery

    const result = await listChecklists(filters)

    response.status(200).json({
      success: true,
      data: result,
    })
  } catch (error) {
    next(error)
  }
}

export async function getChecklistDetailController(
  _request: Request,
  response: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const params =
      response.locals.validatedParams as ChecklistIdParams

    const checklist = await getChecklistDetail(
      params.checklistId,
    )

    response.status(200).json({
      success: true,
      data: {
        checklist,
      },
    })
  } catch (error) {
    next(error)
  }
}

export async function publishChecklistController(
  request: Request,
  response: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const params =
      response.locals.validatedParams as ChecklistIdParams

    const approvedBy = request.auth?.userId

    if (!approvedBy) {
      throw new AppError(
        401,
        'Authentification requise.',
        'AUTHENTICATION_REQUIRED',
      )
    }

    const checklist = await publishChecklist(
      params.checklistId,
      approvedBy,
    )

    response.status(200).json({
      success: true,
      message: 'Checklist publiée avec succès.',
      data: {
        checklist,
      },
    })
  } catch (error) {
    next(error)
  }
}
export async function archiveChecklistController(
  _request: Request,
  response: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const params =
      response.locals.validatedParams as ChecklistIdParams

    const checklist = await archiveChecklist(
      params.checklistId,
    )

    response.status(200).json({
      success: true,
      message: 'Checklist archivée avec succès.',
      data: {
        checklist,
      },
    })
  } catch (error) {
    next(error)
  }
}
export async function createChecklistController(
  request: Request<
    Record<string, never>,
    unknown,
    CreateChecklistBody
  >,
  response: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const creatorId = request.auth?.userId

    if (!creatorId) {
      throw new AppError(
        401,
        'Authentification requise.',
        'AUTHENTICATION_REQUIRED',
      )
    }

    const checklist = await createChecklist(
      request.body,
      creatorId,
    )

    response.status(201).json({
      success: true,
      message: 'Checklist créée avec succès.',
      data: {
        checklist,
      },
    })
  } catch (error) {
    next(error)
  }
}