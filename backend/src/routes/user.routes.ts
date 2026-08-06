import { Router } from 'express'

import {
  createUserController,
  listUsersController,
} from '../controllers/user.controller'
import { authenticateAccessToken } from '../middlewares/authenticate'
import { requirePermission } from '../middlewares/authorize'
import {
  validateBody,
  validateQuery,
} from '../middlewares/validateRequest'
import {
  createUserSchema,
  listUsersQuerySchema,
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