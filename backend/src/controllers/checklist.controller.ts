import type {
  NextFunction,
  Request,
  Response,
} from 'express'

import { listChecklistCategories } from '../services/checklist-category.service'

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