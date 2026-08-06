import type { RowDataPacket } from 'mysql2'

import { databasePool } from '../config/database'
import { AppError } from '../middlewares/errorHandler'

interface UserStatusRow extends RowDataPacket {
  id: number
  employee_number: string
  first_name: string
  last_name: string
  email: string
  is_active: number
  role_id: number
  role_code: string
  role_name: string
}

interface ActiveAdminRow extends RowDataPacket {
  id: number
}

interface UpdateUserStatusInput {
  targetUserId: number
  actorUserId: number
  isActive: boolean
}

export async function updateUserStatus(
  input: UpdateUserStatusInput,
) {
  const connection = await databasePool.getConnection()

  try {
    await connection.beginTransaction()

    const [userRows] =
      await connection.execute<UserStatusRow[]>(
        `
          SELECT
            u.id,
            u.employee_number,
            u.first_name,
            u.last_name,
            u.email,
            u.is_active,
            u.role_id,
            r.code AS role_code,
            r.name AS role_name
          FROM users AS u
          INNER JOIN roles AS r
            ON r.id = u.role_id
          WHERE u.id = ?
          FOR UPDATE
        `,
        [input.targetUserId],
      )

    const user = userRows[0]

    if (!user) {
      throw new AppError(
        404,
        'Utilisateur introuvable.',
        'USER_NOT_FOUND',
      )
    }

    if (
      input.actorUserId === input.targetUserId &&
      !input.isActive
    ) {
      throw new AppError(
        409,
        'Vous ne pouvez pas désactiver votre propre compte.',
        'CANNOT_DISABLE_OWN_ACCOUNT',
      )
    }

    if (
      user.role_code === 'ADMIN' &&
      Boolean(user.is_active) &&
      !input.isActive
    ) {
      const [activeAdminRows] =
        await connection.execute<ActiveAdminRow[]>(
          `
            SELECT id
            FROM users
            WHERE role_id = ?
              AND is_active = 1
            FOR UPDATE
          `,
          [user.role_id],
        )

      if (activeAdminRows.length <= 1) {
        throw new AppError(
          409,
          'Le dernier administrateur actif ne peut pas être désactivé.',
          'LAST_ACTIVE_ADMIN',
        )
      }
    }

    await connection.execute(
      `
        UPDATE users
        SET is_active = ?
        WHERE id = ?
      `,
      [
        input.isActive ? 1 : 0,
        input.targetUserId,
      ],
    )

    await connection.commit()

    return {
      id: user.id,
      employeeNumber: user.employee_number,
      firstName: user.first_name,
      lastName: user.last_name,
      email: user.email,
      isActive: input.isActive,
      role: {
        code: user.role_code,
        name: user.role_name,
      },
    }
  } catch (error) {
    await connection.rollback()
    throw error
  } finally {
    connection.release()
  }
}