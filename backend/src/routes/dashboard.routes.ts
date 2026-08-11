import { Router } from 'express'

import {
  getDashboardSummaryController,
} from '../controllers/dashboard.controller'
import { authenticateAccessToken } from '../middlewares/authenticate'
import { requirePermission } from '../middlewares/authorize'

export const dashboardRouter = Router()

dashboardRouter.use(
  authenticateAccessToken,
)

dashboardRouter.get(
  '/summary',
  requirePermission('dashboard.view'),
  getDashboardSummaryController,
)