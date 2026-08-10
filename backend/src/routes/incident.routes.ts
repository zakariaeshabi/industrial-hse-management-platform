import { Router } from 'express'

import {
  createIncidentController,
  getIncidentDetailController,
  listIncidentsController,
} from '../controllers/incident.controller'
import { authenticateAccessToken } from '../middlewares/authenticate'
import { requirePermission } from '../middlewares/authorize'
import {
  validateBody,
  validateParams,
  validateQuery,
} from '../middlewares/validateRequest'
import {
  createIncidentSchema,
  incidentIdParamsSchema,
  listIncidentsQuerySchema,
} from '../validators/incident.validator'

export const incidentRouter = Router()

incidentRouter.use(authenticateAccessToken)

incidentRouter.get(
  '/',
  requirePermission('incidents.view'),
  validateQuery(listIncidentsQuerySchema),
  listIncidentsController,
)

incidentRouter.get(
  '/:incidentId',
  requirePermission('incidents.view'),
  validateParams(incidentIdParamsSchema),
  getIncidentDetailController,
)

incidentRouter.post(
  '/',
  requirePermission('incidents.create'),
  validateBody(createIncidentSchema),
  createIncidentController,
)