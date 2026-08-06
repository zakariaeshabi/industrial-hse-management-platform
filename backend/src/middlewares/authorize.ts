import type { RequestHandler } from 'express'

import { userHasPermission } from '../services/authorization.service'
import { AppError } from './errorHandler'

export function requirePermission(
  permissionCode: string,
): RequestHandler {
  return async (request, _response, next) => {
    try {
      const userId = request.auth?.userId

      if (!userId) {
        throw new AppError(
          401,
          'Authentification requise.',
          'AUTHENTICATION_REQUIRED',
        )
      }

      const isAllowed = await userHasPermission(
        userId,
        permissionCode,
      )

      if (!isAllowed) {
        throw new AppError(
          403,
          'Vous ne disposez pas de la permission nécessaire.',
          'INSUFFICIENT_PERMISSION',
        )
      }

      next()
    } catch (error) {
      next(error)
    }
  }
}