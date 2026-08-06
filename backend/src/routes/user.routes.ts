import { Router } from 'express'

import { listUsersController } from '../controllers/user.controller'
import { authenticateAccessToken } from '../middlewares/authenticate'
import { requirePermission } from '../middlewares/authorize'
import { validateQuery } from '../middlewares/validateRequest'
import { listUsersQuerySchema } from '../validators/user.validator'

export const userRouter = Router()

userRouter.get(
  '/',
  authenticateAccessToken,
  requirePermission('users.view'),
  validateQuery(listUsersQuerySchema),
  listUsersController,
)