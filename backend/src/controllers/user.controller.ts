import type {
  NextFunction,
  Request,
  Response,
} from 'express'

import { createUser } from '../services/create-user.service'
import { listUsers } from '../services/user.service'
import type {
  CreateUserBody,
  ListUsersQuery,
} from '../validators/user.validator'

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

export async function createUserController(
  request: Request<
    Record<string, never>,
    unknown,
    CreateUserBody
  >,
  response: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const user = await createUser(request.body)

    response.status(201).json({
      success: true,
      message: 'Utilisateur créé avec succès.',
      data: {
        user,
      },
    })
  } catch (error) {
    next(error)
  }
}