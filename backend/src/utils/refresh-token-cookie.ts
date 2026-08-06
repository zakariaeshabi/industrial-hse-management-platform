import type {
  CookieOptions,
  Response,
} from 'express'

import { env } from '../config/env'

export const REFRESH_TOKEN_COOKIE_NAME =
  'hse_jfc2_refresh'

const baseCookieOptions: CookieOptions = {
  httpOnly: true,
  secure: env.NODE_ENV === 'production',
  sameSite: 'strict',
  path: '/api/v1/auth',
}

export function setRefreshTokenCookie(
  response: Response,
  refreshToken: string,
): void {
  response.cookie(
    REFRESH_TOKEN_COOKIE_NAME,
    refreshToken,
    {
      ...baseCookieOptions,
      maxAge:
        env.REFRESH_TOKEN_EXPIRES_DAYS *
        24 *
        60 *
        60 *
        1000,
    },
  )
}

export function clearRefreshTokenCookie(
  response: Response,
): void {
  response.clearCookie(
    REFRESH_TOKEN_COOKIE_NAME,
    baseCookieOptions,
  )
}