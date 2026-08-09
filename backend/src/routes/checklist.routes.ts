import { Router } from 'express'

import { listChecklistCategoriesController } from '../controllers/checklist.controller'
import { authenticateAccessToken } from '../middlewares/authenticate'
import { requirePermission } from '../middlewares/authorize'

export const checklistRouter = Router()

checklistRouter.use(authenticateAccessToken)

checklistRouter.get(
  '/categories',
  requirePermission('checklists.view'),
  listChecklistCategoriesController,
)