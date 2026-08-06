import type {
  NextFunction,
  Request,
  Response,
} from 'express'
import {
  JsonWebTokenError,
  TokenExpiredError,
  verify,
} from 'jsonwebtoken'

import { env } from '../config/env'
import { AppError } from './errorHandler'

export function authenticateAccessToken(
  request: Request,
  _response: Response,
  next: NextFunction,
): void {
  const authorization = request.header('authorization')

  if (!authorization) {
    next(
      new AppError(
        401,
        'Authentification requise.',
        'AUTHENTICATION_REQUIRED',
      ),
    )
    return
  }

  const [scheme, token] = authorization.split(' ')

  if (scheme !== 'Bearer' || !token) {
    next(
      new AppError(
        401,
        'Jeton d’accès invalide.',
        'INVALID_ACCESS_TOKEN',
      ),
    )
    return
  }

  try {
    const payload = verify(token, env.JWT_ACCESS_SECRET, {
      issuer: 'hse-jfc2-api',
      audience: 'hse-jfc2-web',
    })

    if (
      typeof payload === 'string' ||
      !payload.sub ||
      typeof payload.role !== 'string'
    ) {
      throw new JsonWebTokenError('Payload JWT invalide')
    }

    const userId = Number(payload.sub)

    if (!Number.isSafeInteger(userId) || userId <= 0) {
      throw new JsonWebTokenError('Identifiant JWT invalide')
    }

    request.auth = {
      userId,
      role: payload.role,
    }

    next()
  } catch (error) {
    if (error instanceof TokenExpiredError) {
      next(
        new AppError(
          401,
          'Le jeton d’accès a expiré.',
          'ACCESS_TOKEN_EXPIRED',
        ),
      )
      return
    }

    next(
      new AppError(
        401,
        'Jeton d’accès invalide.',
        'INVALID_ACCESS_TOKEN',
      ),
    )
  }
}