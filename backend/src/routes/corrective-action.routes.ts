import { Router } from 'express'

import {
  createCorrectiveActionController,
  getCorrectiveActionDetailController,
  listCorrectiveActionsController,
  updateCorrectiveActionProgressController,
  verifyCorrectiveActionController,
} from '../controllers/corrective-action.controller'
import { authenticateAccessToken } from '../middlewares/authenticate'
import { requirePermission } from '../middlewares/authorize'
import {
  validateBody,
  validateParams,
  validateQuery,
} from '../middlewares/validateRequest'
import {
  correctiveActionIdParamsSchema,
  createCorrectiveActionSchema,
  listCorrectiveActionsQuerySchema,
  updateCorrectiveActionProgressSchema,
} from '../validators/corrective-action.validator'

export const correctiveActionRouter = Router()

correctiveActionRouter.use(
  authenticateAccessToken,
)

correctiveActionRouter.get(
  '/',
  requirePermission(
    'corrective_actions.view',
  ),
  validateQuery(
    listCorrectiveActionsQuerySchema,
  ),
  listCorrectiveActionsController,
)

correctiveActionRouter.get(
  '/:correctiveActionId',
  requirePermission(
    'corrective_actions.view',
  ),
  validateParams(
    correctiveActionIdParamsSchema,
  ),
  getCorrectiveActionDetailController,
)

correctiveActionRouter.patch(
  '/:correctiveActionId/progress',
  requirePermission(
    'corrective_actions.update',
  ),
  validateParams(
    correctiveActionIdParamsSchema,
  ),
  validateBody(
    updateCorrectiveActionProgressSchema,
  ),
  updateCorrectiveActionProgressController,
)

correctiveActionRouter.patch(
  '/:correctiveActionId/verify',
  requirePermission(
    'corrective_actions.verify',
  ),
  validateParams(
    correctiveActionIdParamsSchema,
  ),
  verifyCorrectiveActionController,
)

correctiveActionRouter.post(
  '/',
  requirePermission(
    'corrective_actions.create',
  ),
  validateBody(
    createCorrectiveActionSchema,
  ),
  createCorrectiveActionController,
)