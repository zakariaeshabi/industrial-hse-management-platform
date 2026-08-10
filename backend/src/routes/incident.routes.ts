import { Router } from 'express'

import { createIncidentController } from '../controllers/incident.controller'
import { authenticateAccessToken } from '../middlewares/authenticate'
import { requirePermission } from '../middlewares/authorize'
import { validateBody } from '../middlewares/validateRequest'
import { createIncidentSchema } from '../validators/incident.validator'

export const incidentRouter = Router()

incidentRouter.use(authenticateAccessToken)

incidentRouter.post(
  '/',
  requirePermission('incidents.create'),
  validateBody(createIncidentSchema),
  createIncidentController,
)