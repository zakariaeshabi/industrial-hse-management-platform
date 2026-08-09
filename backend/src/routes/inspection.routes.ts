import { Router } from 'express'

import {
  createInspectionController,
  listInspectionsController,
} from '../controllers/inspection.controller'
import { authenticateAccessToken } from '../middlewares/authenticate'
import { requirePermission } from '../middlewares/authorize'
import {
  validateBody,
  validateQuery,
} from '../middlewares/validateRequest'
import {
  createInspectionSchema,
  listInspectionsQuerySchema,
} from '../validators/inspection.validator'

export const inspectionRouter = Router()

inspectionRouter.use(authenticateAccessToken)

inspectionRouter.get(
  '/',
  requirePermission('inspections.view'),
  validateQuery(listInspectionsQuerySchema),
  listInspectionsController,
)

inspectionRouter.post(
  '/',
  requirePermission('inspections.plan'),
  validateBody(createInspectionSchema),
  createInspectionController,
)