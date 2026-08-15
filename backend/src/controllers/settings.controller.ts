import type {
  NextFunction,
  Request,
  Response,
} from 'express'

import { AppError } from '../middlewares/errorHandler'
import {
  createChecklistCategorySetting,
  createWorkZone,
  getSettingsSnapshot,
  listActiveWorkZoneOptions,
  updateChecklistCategorySetting,
  updateGeneralSettings,
  updateSiteSettings,
  updateWorkZone,
  getApplicationSettings,
} from '../services/settings.service'
import type {
  ChecklistCategorySettingsBody,
  SettingsEntityIdParams,
  UpdateGeneralSettingsBody,
  UpdateSiteSettingsBody,
  WorkZoneBody,
} from '../validators/settings.validator'

function getAuthenticatedUserId(
  request: Request,
): number {
  const userId = request.auth?.userId

  if (!userId) {
    throw new AppError(
      401,
      'Authentification requise.',
      'AUTHENTICATION_REQUIRED',
    )
  }

  return userId
}

export async function listWorkZoneOptionsController(
  request: Request,
  response: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const workZones =
      await listActiveWorkZoneOptions(
        getAuthenticatedUserId(request),
      )

    response.status(200).json({
      success: true,
      data: {
        workZones,
      },
    })
  } catch (error) {
    next(error)
  }
}

export async function getSettingsController(
  request: Request,
  response: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const settings =
      await getSettingsSnapshot(
        getAuthenticatedUserId(request),
      )

    response.status(200).json({
      success: true,
      data: settings,
    })
  } catch (error) {
    next(error)
  }
}
export async function getApplicationSettingsController(
  _request: Request,
  response: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const general =
      await getApplicationSettings()

    response.status(200).json({
      success: true,
      data: {
        general,
      },
    })
  } catch (error) {
    next(error)
  }
}
export async function updateSiteSettingsController(
  request: Request<
    Record<string, never>,
    unknown,
    UpdateSiteSettingsBody
  >,
  response: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const site =
      await updateSiteSettings(
        getAuthenticatedUserId(request),
        request.body,
      )

    response.status(200).json({
      success: true,
      message:
        'Informations du site mises à jour.',
      data: {
        site,
      },
    })
  } catch (error) {
    next(error)
  }
}

export async function createWorkZoneController(
  request: Request<
    Record<string, never>,
    unknown,
    WorkZoneBody
  >,
  response: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const workZone =
      await createWorkZone(
        getAuthenticatedUserId(request),
        request.body,
      )

    response.status(201).json({
      success: true,
      message:
        'Zone de travail créée avec succès.',
      data: {
        workZone,
      },
    })
  } catch (error) {
    next(error)
  }
}

export async function updateWorkZoneController(
  request: Request<
    Record<string, never>,
    unknown,
    WorkZoneBody
  >,
  response: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const params =
      response.locals
        .validatedParams as SettingsEntityIdParams

    const workZone =
      await updateWorkZone(
        getAuthenticatedUserId(request),
        params.entityId,
        request.body,
      )

    response.status(200).json({
      success: true,
      message:
        'Zone de travail mise à jour.',
      data: {
        workZone,
      },
    })
  } catch (error) {
    next(error)
  }
}

export async function createChecklistCategorySettingsController(
  request: Request<
    Record<string, never>,
    unknown,
    ChecklistCategorySettingsBody
  >,
  response: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const category =
      await createChecklistCategorySetting(
        request.body,
      )

    response.status(201).json({
      success: true,
      message:
        'Catégorie créée avec succès.',
      data: {
        category,
      },
    })
  } catch (error) {
    next(error)
  }
}

export async function updateChecklistCategorySettingsController(
  request: Request<
    Record<string, never>,
    unknown,
    ChecklistCategorySettingsBody
  >,
  response: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const params =
      response.locals
        .validatedParams as SettingsEntityIdParams

    const category =
      await updateChecklistCategorySetting(
        params.entityId,
        request.body,
      )

    response.status(200).json({
      success: true,
      message:
        'Catégorie mise à jour.',
      data: {
        category,
      },
    })
  } catch (error) {
    next(error)
  }
}

export async function updateGeneralSettingsController(
  request: Request<
    Record<string, never>,
    unknown,
    UpdateGeneralSettingsBody
  >,
  response: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const general =
      await updateGeneralSettings(
        request.body,
      )

    response.status(200).json({
      success: true,
      message:
        'Paramètres généraux mis à jour.',
      data: {
        general,
      },
    })
  } catch (error) {
    next(error)
  }
}