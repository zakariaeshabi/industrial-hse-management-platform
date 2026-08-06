import type {
  NextFunction,
  Request,
  Response,
} from 'express'

import { AppError } from '../middlewares/errorHandler'
import { authenticateUser } from '../services/auth.service'
import { getCurrentUserProfile } from '../services/current-user.service'
import {
  accessTokenExpiresInSeconds,
  createAccessToken,
  issueRefreshToken,
  revokeRefreshToken,
  rotateRefreshToken,
} from '../services/token.service'
import {
  clearRefreshTokenCookie,
  REFRESH_TOKEN_COOKIE_NAME,
  setRefreshTokenCookie,
} from '../utils/refresh-token-cookie'
import type { LoginBody } from '../validators/auth.validator'

function getSessionMetadata(request: Request) {
  return {
    ipAddress: request.ip,
    userAgent: request.get('user-agent'),
  }
}

function getRefreshToken(
  request: Request,
): string | null {
  const token =
    request.cookies?.[REFRESH_TOKEN_COOKIE_NAME]

  return typeof token === 'string'
    ? token
    : null
}

export async function loginController(
  request: Request<
    Record<string, never>,
    unknown,
    LoginBody
  >,
  response: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const result = await authenticateUser(request.body)

    const refreshToken = await issueRefreshToken(
      result.user.id,
      getSessionMetadata(request),
    )

    setRefreshTokenCookie(response, refreshToken)

    response.status(200).json({
      success: true,
      message: 'Connexion réussie.',
      data: result,
    })
  } catch (error) {
    next(error)
  }
}

export async function refreshSessionController(
  request: Request,
  response: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const refreshToken = getRefreshToken(request)

    if (!refreshToken) {
      throw new AppError(
        401,
        'La session est invalide ou expirée.',
        'REFRESH_TOKEN_REQUIRED',
      )
    }

    const session = await rotateRefreshToken(
      refreshToken,
      getSessionMetadata(request),
    )

    const accessToken = createAccessToken(
      session.userId,
      session.roleCode,
    )

    setRefreshTokenCookie(
      response,
      session.refreshToken,
    )

    response.status(200).json({
      success: true,
      message: 'Session renouvelée avec succès.',
      data: {
        accessToken,
        tokenType: 'Bearer',
        expiresIn: accessTokenExpiresInSeconds,
      },
    })
  } catch (error) {
    if (
      error instanceof AppError &&
      error.statusCode === 401
    ) {
      clearRefreshTokenCookie(response)
    }

    next(error)
  }
}

export async function logoutController(
  request: Request,
  response: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const refreshToken = getRefreshToken(request)

    if (refreshToken) {
      await revokeRefreshToken(refreshToken)
    }

    clearRefreshTokenCookie(response)

    response.status(200).json({
      success: true,
      message: 'Déconnexion réussie.',
    })
  } catch (error) {
    clearRefreshTokenCookie(response)
    next(error)
  }
}

export async function getCurrentUserController(
  request: Request,
  response: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const userId = request.auth?.userId

    if (!userId) {
      throw new AppError(
        401,
        'Authentification requise.',
        'AUTHENTICATION_REQUIRED',
      )
    }

    const user = await getCurrentUserProfile(userId)

    response.status(200).json({
      success: true,
      data: {
        user,
      },
    })
  } catch (error) {
    next(error)
  }
}