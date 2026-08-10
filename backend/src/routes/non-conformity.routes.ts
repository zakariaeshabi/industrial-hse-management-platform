import { Router } from 'express'

import {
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
  createNonConformitySchema,
  listNonConformitiesQuerySchema,
  nonConformityIdParamsSchema,
} from '../validators/non-conformity.validator'

export const nonConformityRouter = Router()

nonConformityRouter.use(authenticateAccessToken)

nonConformityRouter.get(
  '/',
  requirePermission('non_conformities.view'),
  validateQuery(listNonConformitiesQuerySchema),
  listNonConformitiesController,
)

nonConformityRouter.get(
  '/:nonConformityId',
  requirePermission('non_conformities.view'),
  validateParams(nonConformityIdParamsSchema),
  getNonConformityDetailController,
)

nonConformityRouter.post(
  '/',
  requirePermission('non_conformities.create'),
  validateBody(createNonConformitySchema),
  createNonConformityController,
)