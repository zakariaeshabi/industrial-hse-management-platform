import type {
  NextFunction,
  Request,
  Response,
} from 'express'

import { authenticateUser } from '../services/auth.service'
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