import { Router } from 'express'

import {
  archiveChecklistController,
  createChecklistController,
  getChecklistDetailController,
  listChecklistCategoriesController,
  listChecklistsController,
  publishChecklistController,
} from '../controllers/checklist.controller'
import { authenticateAccessToken } from '../middlewares/authenticate'
import { requirePermission } from '../middlewares/authorize'
import {
  validateBody,
  validateParams,
  validateQuery,
} from '../middlewares/validateRequest'
import {
  checklistIdParamsSchema,
  createChecklistSchema,
  listChecklistsQuerySchema,
} from '../validators/checklist.validator'

export const checklistRouter = Router()

checklistRouter.use(authenticateAccessToken)

checklistRouter.get(
  '/categories',
  requirePermission('checklists.view'),
  listChecklistCategoriesController,
)

checklistRouter.get(
  '/',
  requirePermission('checklists.view'),
  validateQuery(listChecklistsQuerySchema),
  listChecklistsController,
)

checklistRouter.patch(
  '/:checklistId/publish',
  requirePermission('checklists.publish'),
  validateParams(checklistIdParamsSchema),
  publishChecklistController,
)

checklistRouter.patch(
  '/:checklistId/archive',
  requirePermission('checklists.archive'),
  validateParams(checklistIdParamsSchema),
  archiveChecklistController,
)

checklistRouter.get(
  '/:checklistId',
  requirePermission('checklists.view'),
  validateParams(checklistIdParamsSchema),
  getChecklistDetailController,
)

checklistRouter.post(
  '/',
  requirePermission('checklists.create'),
  validateBody(createChecklistSchema),
  createChecklistController,
)