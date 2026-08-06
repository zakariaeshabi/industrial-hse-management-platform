import type {
  NextFunction,
  Request,
  Response,
} from 'express'

import { AppError } from '../middlewares/errorHandler'
import { authenticateUser } from '../services/auth.service'
import { getCurrentUserProfile } from '../services/current-user.service'
import type { LoginBody } from '../validators/auth.validator'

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

    response.status(200).json({
      success: true,
      message: 'Connexion réussie.',
      data: result,
    })
  } catch (error) {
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