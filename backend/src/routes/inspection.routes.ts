import { Router } from 'express'

import {
  createInspectionController,
  listInspectionsController,
  startInspectionController,
} from '../controllers/inspection.controller'
import { authenticateAccessToken } from '../middlewares/authenticate'
import { requirePermission } from '../middlewares/authorize'
import {
  validateBody,
  validateParams,
  validateQuery,
} from '../middlewares/validateRequest'
import {
  createInspectionSchema,
  inspectionIdParamsSchema,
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

inspectionRouter.patch(
  '/:inspectionId/start',
  requirePermission('inspections.execute'),
  validateParams(inspectionIdParamsSchema),
  startInspectionController,
)

inspectionRouter.post(
  '/',
  requirePermission('inspections.plan'),
  validateBody(createInspectionSchema),
  createInspectionController,
)