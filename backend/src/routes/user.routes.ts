import { Router } from 'express'

import {
  createUserController,
  listUsersController,
  updateUserStatusController,
} from '../controllers/user.controller'
import { authenticateAccessToken } from '../middlewares/authenticate'
import { requirePermission } from '../middlewares/authorize'
import {
  validateBody,
  validateParams,
  validateQuery,
} from '../middlewares/validateRequest'
import {
  createUserSchema,
  listUsersQuerySchema,
  updateUserStatusSchema,
  userIdParamsSchema,
} from '../validators/user.validator'

export const userRouter = Router()

userRouter.use(authenticateAccessToken)

userRouter.get(
  '/',
  requirePermission('users.view'),
  validateQuery(listUsersQuerySchema),
  listUsersController,
)

userRouter.post(
  '/',
  requirePermission('users.create'),
  validateBody(createUserSchema),
  createUserController,
)

userRouter.patch(
  '/:userId/status',
  requirePermission('users.manage_status'),
  validateParams(userIdParamsSchema),
  validateBody(updateUserStatusSchema),
  updateUserStatusController,
)