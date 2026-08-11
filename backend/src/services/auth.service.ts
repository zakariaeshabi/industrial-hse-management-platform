import bcrypt from 'bcryptjs'
import type { RowDataPacket } from 'mysql2'

import { databasePool } from '../config/database'
import { AppError } from '../middlewares/errorHandler'
import {
  accessTokenExpiresInSeconds,
  createAccessToken,
} from './token.service'

interface LoginCredentials {
  email: string
  password: string
}

interface AuthUserRow extends RowDataPacket {
  id: number
  employee_number: string
  first_name: string
  last_name: string
  email: string
  password_hash: string
  job_title: string | null
  department: string | null
  is_active: number

  role_id: number
  role_code: string
  role_name: string

  site_id: number
  site_code: string
  site_name: string
  site_location: string | null
}

interface PermissionRow extends RowDataPacket {
  code: string
}

export interface LoginResult {
  accessToken: string
  tokenType: 'Bearer'
  expiresIn: number

  user: {
    id: number
    employeeNumber: string
    firstName: string
    lastName: string
    email: string
    jobTitle: string | null
    department: string | null
    isActive: boolean

    role: {
      id: number
      code: string
      name: string
    }

    site: {
      id: number
      code: string
      name: string
      location: string | null
    }

    permissions: string[]
  }
}

export async function authenticateUser(
  credentials: LoginCredentials,
): Promise<LoginResult> {
  const email =
    credentials.email.trim().toLowerCase()

  const [userRows] =
    await databasePool.execute<AuthUserRow[]>(
      `
        SELECT
          u.id,
          u.employee_number,
          u.first_name,
          u.last_name,
          u.email,
          u.password_hash,
          u.job_title,
          u.department,
          u.is_active,

          r.id AS role_id,
          r.code AS role_code,
          r.name AS role_name,

          s.id AS site_id,
          s.code AS site_code,
          s.name AS site_name,
          s.location AS site_location

        FROM users AS u

        INNER JOIN roles AS r
          ON r.id = u.role_id

        INNER JOIN sites AS s
          ON s.id = u.site_id

        WHERE u.email = ?
        LIMIT 1
      `,
      [email],
    )

  const user = userRows[0]

  if (!user) {
    throw new AppError(
      401,
      'Adresse e-mail ou mot de passe incorrect.',
      'INVALID_CREDENTIALS',
    )
  }

  const passwordIsValid =
    await bcrypt.compare(
      credentials.password,
      user.password_hash,
    )

  if (!passwordIsValid) {
    throw new AppError(
      401,
      'Adresse e-mail ou mot de passe incorrect.',
      'INVALID_CREDENTIALS',
    )
  }

  if (!user.is_active) {
    throw new AppError(
      403,
      'Ce compte utilisateur est désactivé.',
      'ACCOUNT_DISABLED',
    )
  }

  const [permissionRows] =
    await databasePool.execute<PermissionRow[]>(
      `
        SELECT p.code
        FROM permissions AS p

        INNER JOIN role_permissions AS rp
          ON rp.permission_id = p.id

        WHERE rp.role_id = ?
        ORDER BY p.code
      `,
      [user.role_id],
    )

  const permissions = permissionRows.map(
    (permission) => permission.code,
  )

  const accessToken = createAccessToken(
    user.id,
    user.role_code,
  )

  return {
    accessToken,
    tokenType: 'Bearer',
    expiresIn: accessTokenExpiresInSeconds,

    user: {
      id: user.id,
      employeeNumber: user.employee_number,
      firstName: user.first_name,
      lastName: user.last_name,
      email: user.email,
      jobTitle: user.job_title,
      department: user.department,
      isActive: Boolean(user.is_active),

      role: {
        id: user.role_id,
        code: user.role_code,
        name: user.role_name,
      },

      site: {
        id: user.site_id,
        code: user.site_code,
        name: user.site_name,
        location: user.site_location,
      },

      permissions,
    },
  }
}