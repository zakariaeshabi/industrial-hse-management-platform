import type {
  NextFunction,
  Request,
  Response,
} from 'express'
import { z, type ZodType } from 'zod'

export const validateBody =
  (schema: ZodType) =>
  (
    request: Request,
    response: Response,
    next: NextFunction,
  ): void => {
    const result = schema.safeParse(request.body)

    if (!result.success) {
      response.status(422).json({
        success: false,
        message: 'Les données envoyées sont invalides.',
        errors: z.flattenError(result.error).fieldErrors,
      })

      return
    }

    request.body = result.data
    next()
  }

export const validateQuery =
  (schema: ZodType) =>
  (
    request: Request,
    response: Response,
    next: NextFunction,
  ): void => {
    const result = schema.safeParse(request.query)

    if (!result.success) {
      response.status(422).json({
        success: false,
        message: 'Les paramètres de recherche sont invalides.',
        errors: z.flattenError(result.error).fieldErrors,
      })

      return
    }

    response.locals.validatedQuery = result.data
    next()
  }

  export const validateParams =
  (schema: ZodType) =>
  (
    request: Request,
    response: Response,
    next: NextFunction,
  ): void => {
    const result = schema.safeParse(request.params)

    if (!result.success) {
      response.status(422).json({
        success: false,
        message: 'Les paramètres de la route sont invalides.',
        errors: z.flattenError(result.error).fieldErrors,
      })

      return
    }

    response.locals.validatedParams = result.data
    next()
  }