import { Router } from 'express'

import {
    closeIncidentController,
  createIncidentController,
  getIncidentDetailController,
  listIncidentsController,
  updateIncidentStatusController,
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
  updateIncidentStatusSchema,
  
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
incidentRouter.patch(
  '/:incidentId/status',
  requirePermission('incidents.update'),
  validateParams(incidentIdParamsSchema),
  validateBody(updateIncidentStatusSchema),
  updateIncidentStatusController,
)
incidentRouter.patch(
  '/:incidentId/close',
  requirePermission('incidents.close'),
  validateParams(incidentIdParamsSchema),
  closeIncidentController,
)
incidentRouter.post(
  '/',
  requirePermission('incidents.create'),
  validateBody(createIncidentSchema),
  createIncidentController,
)