import { Router } from 'express'

import {
  getCurrentUserController,
  loginController,
  logoutController,
  refreshSessionController,
} from '../controllers/auth.controller'
import { authenticateAccessToken } from '../middlewares/authenticate'
import { validateBody } from '../middlewares/validateRequest'
import { loginSchema } from '../validators/auth.validator'

export const authRouter = Router()

authRouter.post(
  '/login',
  validateBody(loginSchema),
  loginController,
)

authRouter.post(
  '/refresh',
  refreshSessionController,
)

authRouter.post(
  '/logout',
  logoutController,
)

authRouter.get(
  '/me',
  authenticateAccessToken,
  getCurrentUserController,
)