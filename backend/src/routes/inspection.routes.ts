import { Router } from 'express'

import { createInspectionController } from '../controllers/inspection.controller'
import { authenticateAccessToken } from '../middlewares/authenticate'
import { requirePermission } from '../middlewares/authorize'
import { validateBody } from '../middlewares/validateRequest'
import { createInspectionSchema } from '../validators/inspection.validator'

export const inspectionRouter = Router()

inspectionRouter.use(authenticateAccessToken)

inspectionRouter.post(
  '/',
  requirePermission('inspections.plan'),
  validateBody(createInspectionSchema),
  createInspectionController,
)