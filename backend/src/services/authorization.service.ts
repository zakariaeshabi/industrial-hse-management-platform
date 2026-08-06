import type { RowDataPacket } from 'mysql2'

import { databasePool } from '../config/database'

interface PermissionCheckRow extends RowDataPacket {
  has_permission: number
}

export async function userHasPermission(
  userId: number,
  permissionCode: string,
): Promise<boolean> {
  const [rows] =
    await databasePool.execute<PermissionCheckRow[]>(
      `
        SELECT 1 AS has_permission
        FROM users AS u
        INNER JOIN role_permissions AS rp
          ON rp.role_id = u.role_id
        INNER JOIN permissions AS p
          ON p.id = rp.permission_id
        WHERE u.id = ?
          AND u.is_active = 1
          AND p.code = ?
        LIMIT 1
      `,
      [userId, permissionCode],
    )

  return Boolean(rows[0]?.has_permission)
}