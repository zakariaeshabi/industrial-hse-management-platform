import type {
  ErrorRequestHandler,
  RequestHandler,
} from 'express'

import { env } from '../config/env'

export class AppError extends Error {
  constructor(
    public readonly statusCode: number,
    message: string,
    public readonly code?: string,
  ) {
    super(message)
    this.name = 'AppError'
  }
}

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
  if (error instanceof AppError) {
    response.status(error.statusCode).json({
      success: false,
      message: error.message,
      ...(error.code ? { code: error.code } : {}),
    })

    return
  }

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