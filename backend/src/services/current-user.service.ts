import type { RowDataPacket } from 'mysql2'

import { databasePool } from '../config/database'
import { AppError } from '../middlewares/errorHandler'

interface CurrentUserRow extends RowDataPacket {
  id: number
  employee_number: string
  first_name: string
  last_name: string
  email: string
  job_title: string | null
  department: string | null
  role_id: number
  role_code: string
  role_name: string
  site_id: number
  site_code: string
  site_name: string
  site_location: string | null
  is_active: number
}

interface PermissionRow extends RowDataPacket {
  code: string
}

export async function getCurrentUserProfile(
  userId: number,
) {
  const [userRows] =
    await databasePool.execute<CurrentUserRow[]>(
      `
        SELECT
          u.id,
          u.employee_number,
          u.first_name,
          u.last_name,
          u.email,
          u.job_title,
          u.department,
          u.role_id,
          u.is_active,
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
        WHERE u.id = ?
        LIMIT 1
      `,
      [userId],
    )

  const user = userRows[0]

  if (!user || !user.is_active) {
    throw new AppError(
      401,
      'La session utilisateur est invalide.',
      'INVALID_USER_SESSION',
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

  return {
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

    permissions: permissionRows.map(
      (permission) => permission.code,
    ),
  }
}