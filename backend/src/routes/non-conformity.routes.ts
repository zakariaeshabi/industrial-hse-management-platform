import { Router } from 'express'

import {
  closeNonConformityController,
  createNonConformityController,
  getNonConformityDetailController,
  listNonConformitiesController,
} from '../controllers/non-conformity.controller'
import { authenticateAccessToken } from '../middlewares/authenticate'
import { requirePermission } from '../middlewares/authorize'
import {
  validateBody,
  validateParams,
  validateQuery,
} from '../middlewares/validateRequest'
import {
  closeNonConformitySchema,
  createNonConformitySchema,
  listNonConformitiesQuerySchema,
  nonConformityIdParamsSchema,
} from '../validators/non-conformity.validator'

export const nonConformityRouter = Router()

nonConformityRouter.use(
  authenticateAccessToken,
)

nonConformityRouter.get(
  '/',
  requirePermission(
    'non_conformities.view',
  ),
  validateQuery(
    listNonConformitiesQuerySchema,
  ),
  listNonConformitiesController,
)

nonConformityRouter.get(
  '/:nonConformityId',
  requirePermission(
    'non_conformities.view',
  ),
  validateParams(
    nonConformityIdParamsSchema,
  ),
  getNonConformityDetailController,
)

nonConformityRouter.patch(
  '/:nonConformityId/close',
  requirePermission(
    'non_conformities.close',
  ),
  validateParams(
    nonConformityIdParamsSchema,
  ),
  validateBody(
    closeNonConformitySchema,
  ),
  closeNonConformityController,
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