import { Router } from 'express'

import {
  createChecklistCategorySettingsController,
  createWorkZoneController,
  getSettingsController,
  listWorkZoneOptionsController,
  updateChecklistCategorySettingsController,
  updateGeneralSettingsController,
  updateSiteSettingsController,
  updateWorkZoneController,
  getApplicationSettingsController,
} from '../controllers/settings.controller'
import { authenticateAccessToken } from '../middlewares/authenticate'
import { requirePermission } from '../middlewares/authorize'
import {
  validateBody,
  validateParams,
} from '../middlewares/validateRequest'
import {
  checklistCategorySettingsSchema,
  settingsEntityIdParamsSchema,
  updateGeneralSettingsSchema,
  updateSiteSettingsSchema,
  workZoneSchema,
} from '../validators/settings.validator'

export const settingsRouter = Router()

settingsRouter.use(
  authenticateAccessToken,
)
settingsRouter.get(
  '/application',
  getApplicationSettingsController,
)
/*
 * Cette route est accessible à tous les
 * utilisateurs authentifiés.
 *
 * Elle servira plus tard aux formulaires
 * Inspection / Incident / Non-conformité.
 */
settingsRouter.get(
  '/work-zones/options',
  listWorkZoneOptionsController,
)

/*
 * Toutes les routes suivantes nécessitent
 * la permission settings.manage.
 */
settingsRouter.use(
  requirePermission('settings.manage'),
)

settingsRouter.get(
  '/',
  getSettingsController,
)

settingsRouter.patch(
  '/site',
  validateBody(
    updateSiteSettingsSchema,
  ),
  updateSiteSettingsController,
)

settingsRouter.post(
  '/work-zones',
  validateBody(
    workZoneSchema,
  ),
  createWorkZoneController,
)

settingsRouter.patch(
  '/work-zones/:entityId',
  validateParams(
    settingsEntityIdParamsSchema,
  ),
  validateBody(
    workZoneSchema,
  ),
  updateWorkZoneController,
)

settingsRouter.post(
  '/categories',
  validateBody(
    checklistCategorySettingsSchema,
  ),
  createChecklistCategorySettingsController,
)

settingsRouter.patch(
  '/categories/:entityId',
  validateParams(
    settingsEntityIdParamsSchema,
  ),
  validateBody(
    checklistCategorySettingsSchema,
  ),
  updateChecklistCategorySettingsController,
)

settingsRouter.patch(
  '/general',
  validateBody(
    updateGeneralSettingsSchema,
  ),
  updateGeneralSettingsController,
)