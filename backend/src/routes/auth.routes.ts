import { Router } from 'express'

import { loginController } from '../controllers/auth.controller'
import { validateBody } from '../middlewares/validateRequest'
import { loginSchema } from '../validators/auth.validator'

export const authRouter = Router()

authRouter.post(
  '/login',
  validateBody(loginSchema),
  loginController,
)