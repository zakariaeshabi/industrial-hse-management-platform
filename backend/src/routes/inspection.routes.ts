import { Router } from 'express'
import { uploadInspectionEvidenceController } from '../controllers/evidence.controller'
import { uploadSingleEvidence } from '../middlewares/evidenceUpload'
import {
  cancelInspectionController,
  completeInspectionController,
  createInspectionController,
  listInspectionsController,
  getInspectionDetailController,
  saveInspectionAnswerController,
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
  cancelInspectionSchema,
  completeInspectionSchema,
  createInspectionSchema,
  inspectionAnswerParamsSchema,
  inspectionIdParamsSchema,
  listInspectionsQuerySchema,
  saveInspectionAnswerSchema,
} from '../validators/inspection.validator'

export const inspectionRouter = Router()

inspectionRouter.use(authenticateAccessToken)

inspectionRouter.get(
  '/',
  requirePermission('inspections.view'),
  validateQuery(listInspectionsQuerySchema),
  listInspectionsController,
)

inspectionRouter.get(
  '/:inspectionId',
  requirePermission('inspections.view'),
  validateParams(inspectionIdParamsSchema),
  getInspectionDetailController,
)

inspectionRouter.patch(
  '/:inspectionId/start',
  requirePermission('inspections.execute'),
  validateParams(inspectionIdParamsSchema),
  startInspectionController,
)

inspectionRouter.patch(
  '/:inspectionId/complete',
  requirePermission('inspections.execute'),
  validateParams(inspectionIdParamsSchema),
  validateBody(completeInspectionSchema),
  completeInspectionController,
)
inspectionRouter.patch(
  '/:inspectionId/cancel',
  requirePermission('inspections.close'),
  validateParams(inspectionIdParamsSchema),
  validateBody(cancelInspectionSchema),
  cancelInspectionController,
)
inspectionRouter.put(
  '/:inspectionId/answers/:questionId',
  requirePermission('inspections.execute'),
  validateParams(inspectionAnswerParamsSchema),
  validateBody(saveInspectionAnswerSchema),
  saveInspectionAnswerController,
)
inspectionRouter.post(
  '/:inspectionId/evidence',
  requirePermission('inspections.execute'),
  validateParams(inspectionIdParamsSchema),
  uploadSingleEvidence,
  uploadInspectionEvidenceController,
)
inspectionRouter.post(
  '/',
  requirePermission('inspections.plan'),
  validateBody(createInspectionSchema),
  createInspectionController,
)