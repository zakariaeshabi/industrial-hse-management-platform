import type {
  NextFunction,
  Request,
  Response,
} from 'express'

import { AppError } from '../middlewares/errorHandler'
import {
  getDashboardSummary,
} from '../services/dashboard-summary.service'

export async function getDashboardSummaryController(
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

    const summary =
      await getDashboardSummary(
        currentUserId,
      )

    response.status(200).json({
      success: true,
      data: {
        summary,
      },
    })
  } catch (error) {
    next(error)
  }
}