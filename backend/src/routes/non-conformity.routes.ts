import { Router } from 'express'

import { createNonConformityController } from '../controllers/non-conformity.controller'
import { authenticateAccessToken } from '../middlewares/authenticate'
import { requirePermission } from '../middlewares/authorize'
import { validateBody } from '../middlewares/validateRequest'
import { createNonConformitySchema } from '../validators/non-conformity.validator'

export const nonConformityRouter = Router()

nonConformityRouter.use(
  authenticateAccessToken,
)

nonConformityRouter.post(
  '/',
  requirePermission(
    'non_conformities.create',
  ),
  validateBody(
    createNonConformitySchema,
  ),
  createNonConformityController,
)