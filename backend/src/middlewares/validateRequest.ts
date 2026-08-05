import type { NextFunction, Request, Response } from 'express'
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