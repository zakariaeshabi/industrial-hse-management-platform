import type {
  NextFunction,
  Request,
  Response,
} from 'express'

import { listUsers } from '../services/user.service'
import type { ListUsersQuery } from '../validators/user.validator'

export async function listUsersController(
  _request: Request,
  response: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const filters =
      response.locals.validatedQuery as ListUsersQuery

    const result = await listUsers(filters)

    response.status(200).json({
      success: true,
      data: result,
    })
  } catch (error) {
    next(error)
  }
}