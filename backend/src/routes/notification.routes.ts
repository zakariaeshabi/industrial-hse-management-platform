import { Router } from 'express'

import {
  listNotificationsController,
  markAllNotificationsAsReadController,
  markNotificationAsReadController,
} from '../controllers/notification.controller'
import { authenticateAccessToken } from '../middlewares/authenticate'
import { requirePermission } from '../middlewares/authorize'
import {
  validateParams,
  validateQuery,
} from '../middlewares/validateRequest'
import {
  listNotificationsQuerySchema,
  notificationIdParamsSchema,
} from '../validators/notification.validator'

export const notificationRouter = Router()

notificationRouter.use(
  authenticateAccessToken,
)

notificationRouter.get(
  '/',
  requirePermission(
    'notifications.view',
  ),
  validateQuery(
    listNotificationsQuerySchema,
  ),
  listNotificationsController,
)

notificationRouter.patch(
  '/read-all',
  requirePermission(
    'notifications.manage',
  ),
  markAllNotificationsAsReadController,
)

notificationRouter.patch(
  '/:notificationId/read',
  requirePermission(
    'notifications.manage',
  ),
  validateParams(
    notificationIdParamsSchema,
  ),
  markNotificationAsReadController,
)