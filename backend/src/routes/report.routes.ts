import { Router } from 'express'

import { getReportOverviewController } from '../controllers/report.controller'
import { authenticateAccessToken } from '../middlewares/authenticate'
import { requirePermission } from '../middlewares/authorize'
import { validateQuery } from '../middlewares/validateRequest'
import { reportOverviewQuerySchema } from '../validators/report.validator'

export const reportRouter = Router()

reportRouter.use(
  authenticateAccessToken,
)

reportRouter.get(
  '/overview',
  requirePermission('dashboard.view'),
  validateQuery(
    reportOverviewQuerySchema,
  ),
  getReportOverviewController,
)