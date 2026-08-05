import type {
  ErrorRequestHandler,
  RequestHandler,
} from 'express'

import { env } from '../config/env'

export const notFoundHandler: RequestHandler = (
  request,
  response,
) => {
  response.status(404).json({
    success: false,
    message: `Route introuvable : ${request.method} ${request.originalUrl}`,
  })
}

export const errorHandler: ErrorRequestHandler = (
  error,
  _request,
  response,
  _next,
) => {
  const details =
    error instanceof Error
      ? error.message
      : 'Erreur interne inconnue'

  console.error('[API ERROR]', details)

  response.status(500).json({
    success: false,
    message: 'Une erreur interne est survenue.',
    ...(env.NODE_ENV === 'development' ? { details } : {}),
  })
}