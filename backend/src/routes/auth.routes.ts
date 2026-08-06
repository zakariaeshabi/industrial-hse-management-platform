import { Router } from 'express'

import {
  getCurrentUserController,
  loginController,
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

authRouter.get(
  '/me',
  authenticateAccessToken,
  getCurrentUserController,
)