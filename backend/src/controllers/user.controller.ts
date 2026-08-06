import type {
  NextFunction,
  Request,
  Response,
} from 'express'

import { AppError } from '../middlewares/errorHandler'
import { createUser } from '../services/create-user.service'
import { updateUserStatus } from '../services/update-user-status.service'
import { listUsers } from '../services/user.service'
import type {
  CreateUserBody,
  ListUsersQuery,
  UpdateUserStatusBody,
  UserIdParams,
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

export async function updateUserStatusController(
  request: Request,
  response: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const params =
      response.locals.validatedParams as UserIdParams

    const body =
      request.body as UpdateUserStatusBody

    const actorUserId = request.auth?.userId

    if (!actorUserId) {
      throw new AppError(
        401,
        'Authentification requise.',
        'AUTHENTICATION_REQUIRED',
      )
    }

    const user = await updateUserStatus({
      targetUserId: params.userId,
      actorUserId,
      isActive: body.isActive,
    })

    response.status(200).json({
      success: true,
      message: user.isActive
        ? 'Utilisateur activé avec succès.'
        : 'Utilisateur désactivé avec succès.',
      data: {
        user,
      },
    })
  } catch (error) {
    next(error)
  }
}