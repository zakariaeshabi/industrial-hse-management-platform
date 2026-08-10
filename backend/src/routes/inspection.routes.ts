import { Router } from 'express'

import {
  downloadInspectionEvidenceController,
  listInspectionEvidenceController,
  uploadInspectionEvidenceController,
} from '../controllers/evidence.controller'
import {
  cancelInspectionController,
  completeInspectionController,
  createInspectionController,
  getInspectionDetailController,
  listInspectionsController,
  saveInspectionAnswerController,
  startInspectionController,
} from '../controllers/inspection.controller'
import { authenticateAccessToken } from '../middlewares/authenticate'
import { requirePermission } from '../middlewares/authorize'
import { uploadSingleEvidence } from '../middlewares/evidenceUpload'
import {
  validateBody,
  validateParams,
  validateQuery,
} from '../middlewares/validateRequest'
import { inspectionEvidenceParamsSchema } from '../validators/evidence.validator'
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
  '/:inspectionId/evidence',
  requirePermission('inspections.view'),
  validateParams(inspectionIdParamsSchema),
  listInspectionEvidenceController,
)

inspectionRouter.get(
  '/:inspectionId/evidence/:evidenceId/download',
  requirePermission('inspections.view'),
  validateParams(inspectionEvidenceParamsSchema),
  downloadInspectionEvidenceController,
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