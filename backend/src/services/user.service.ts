import type { RowDataPacket } from 'mysql2'

import { databasePool } from '../config/database'
import type { ListUsersQuery } from '../validators/user.validator'

interface UserRow extends RowDataPacket {
  id: number
  employee_number: string
  first_name: string
  last_name: string
  email: string
  job_title: string | null
  department: string | null
  is_active: number
  role_code: string
  role_name: string
  site_code: string
  site_name: string
}

interface CountRow extends RowDataPacket {
  total: number
}

export async function listUsers(
  filters: ListUsersQuery,
) {
  const conditions: string[] = []
  const parameters: Array<string | number> = []

  if (filters.search) {
    const searchValue = `%${filters.search}%`

    conditions.push(`
      (
        u.employee_number LIKE ?
        OR u.first_name LIKE ?
        OR u.last_name LIKE ?
        OR u.email LIKE ?
        OR u.job_title LIKE ?
        OR u.department LIKE ?
      )
    `)

    parameters.push(
      searchValue,
      searchValue,
      searchValue,
      searchValue,
      searchValue,
      searchValue,
    )
  }

  if (filters.status !== 'all') {
    conditions.push('u.is_active = ?')
    parameters.push(filters.status === 'active' ? 1 : 0)
  }

  if (filters.role) {
    conditions.push('r.code = ?')
    parameters.push(filters.role.toUpperCase())
  }

  const whereClause =
    conditions.length > 0
      ? `WHERE ${conditions.join(' AND ')}`
      : ''

  const [countRows] =
    await databasePool.execute<CountRow[]>(
      `
        SELECT COUNT(*) AS total
        FROM users AS u
        INNER JOIN roles AS r
          ON r.id = u.role_id
        INNER JOIN sites AS s
          ON s.id = u.site_id
        ${whereClause}
      `,
      parameters,
    )

  const total = Number(countRows[0]?.total ?? 0)
  const offset = (filters.page - 1) * filters.limit

  const [userRows] =
    await databasePool.execute<UserRow[]>(
      `
        SELECT
          u.id,
          u.employee_number,
          u.first_name,
          u.last_name,
          u.email,
          u.job_title,
          u.department,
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
        ${whereClause}
        ORDER BY
          u.last_name ASC,
          u.first_name ASC,
          u.id ASC
        LIMIT ?
        OFFSET ?
      `,
      [...parameters, filters.limit, offset],
    )

  const totalPages =
    total === 0
      ? 0
      : Math.ceil(total / filters.limit)

  return {
    users: userRows.map((user) => ({
      id: user.id,
      employeeNumber: user.employee_number,
      firstName: user.first_name,
      lastName: user.last_name,
      email: user.email,
      jobTitle: user.job_title,
      department: user.department,
      isActive: Boolean(user.is_active),
      role: {
        code: user.role_code,
        name: user.role_name,
      },
      site: {
        code: user.site_code,
        name: user.site_name,
      },
    })),
    pagination: {
      page: filters.page,
      limit: filters.limit,
      total,
      totalPages,
      hasPreviousPage: filters.page > 1,
      hasNextPage: filters.page < totalPages,
    },
  }
}