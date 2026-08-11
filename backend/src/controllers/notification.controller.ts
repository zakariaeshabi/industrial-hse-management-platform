import type {
  NextFunction,
  Request,
  Response,
} from 'express'

import { AppError } from '../middlewares/errorHandler'
import {
  markAllNotificationsAsRead,
  markNotificationAsRead,
} from '../services/notification-status.service'
import { listNotifications } from '../services/notification.service'
import type {
  ListNotificationsQuery,
  NotificationIdParams,
} from '../validators/notification.validator'

export async function listNotificationsController(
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
        .validatedQuery as ListNotificationsQuery

    const result = await listNotifications(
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

export async function markNotificationAsReadController(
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
        .validatedParams as NotificationIdParams

    const notification =
      await markNotificationAsRead(
        params.notificationId,
        currentUserId,
      )

    response.status(200).json({
      success: true,
      message:
        'Notification marquée comme lue.',
      data: {
        notification,
      },
    })
  } catch (error) {
    next(error)
  }
}

export async function markAllNotificationsAsReadController(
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

    const result =
      await markAllNotificationsAsRead(
        currentUserId,
      )

    response.status(200).json({
      success: true,
      message:
        'Toutes les notifications ont été marquées comme lues.',
      data: result,
    })
  } catch (error) {
    next(error)
  }
}