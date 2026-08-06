import bcrypt from 'bcryptjs'
import { sign } from 'jsonwebtoken'
import type { RowDataPacket } from 'mysql2'

import { databasePool } from '../config/database'
import { env } from '../config/env'
import { AppError } from '../middlewares/errorHandler'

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
  role_id: number
  role_code: string
  role_name: string
  site_code: string
  site_name: string
  is_active: number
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
    role: {
      code: string
      name: string
    }
    site: {
      code: string
      name: string
    }
    permissions: string[]
  }
}

export async function authenticateUser(
  credentials: LoginCredentials,
): Promise<LoginResult> {
  const email = credentials.email.trim().toLowerCase()

  const [userRows] = await databasePool.execute<AuthUserRow[]>(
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
        u.role_id,
        u.is_active,
        r.code AS role_code,
        r.name AS role_name,
        s.code AS site_code,
        s.name AS site_name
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

  const passwordIsValid = await bcrypt.compare(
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

  const expiresIn = env.JWT_ACCESS_EXPIRES_MINUTES * 60

  const accessToken = sign(
    {
      role: user.role_code,
    },
    env.JWT_ACCESS_SECRET,
    {
      subject: String(user.id),
      expiresIn,
      issuer: 'hse-jfc2-api',
      audience: 'hse-jfc2-web',
    },
  )

  return {
    accessToken,
    tokenType: 'Bearer',
    expiresIn,
    user: {
      id: user.id,
      employeeNumber: user.employee_number,
      firstName: user.first_name,
      lastName: user.last_name,
      email: user.email,
      jobTitle: user.job_title,
      department: user.department,
      role: {
        code: user.role_code,
        name: user.role_name,
      },
      site: {
        code: user.site_code,
        name: user.site_name,
      },
      permissions,
    },
  }
}