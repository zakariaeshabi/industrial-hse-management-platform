import type { RowDataPacket } from 'mysql2'

import { databasePool } from '../config/database'
import type {
  ListNotificationsQuery,
} from '../validators/notification.validator'

interface CountRow extends RowDataPacket {
  total: number | string
}

interface NotificationRow
  extends RowDataPacket {
  id: number
  notificationType: string
  title: string
  message: string
  relatedEntityType: string | null
  relatedEntityId: number | null
  isRead: number
  readAt: Date | string | null
  createdAt: Date | string
}

interface NotificationListResult {
  notifications: Array<
    Record<string, unknown>
  >
  unreadCount: number
  pagination: {
    page: number
    limit: number
    total: number
    totalPages: number
    hasPreviousPage: boolean
    hasNextPage: boolean
  }
}

type SqlParameter = string | number

export async function listNotifications(
  filters: ListNotificationsQuery,
  currentUserId: number,
): Promise<NotificationListResult> {
  const conditions: string[] = [
    'notification.user_id = ?',
  ]

  const parameters: SqlParameter[] = [
    currentUserId,
  ]

  if (filters.status === 'unread') {
    conditions.push(
      'notification.is_read = 0',
    )
  }

  if (filters.status === 'read') {
    conditions.push(
      'notification.is_read = 1',
    )
  }

  if (
    filters.notificationType !== 'all'
  ) {
    conditions.push(
      'notification.notification_type = ?',
    )

    parameters.push(
      filters.notificationType,
    )
  }

  const whereClause = `
    WHERE ${conditions.join(' AND ')}
  `

  const [countRows] =
    await databasePool.execute<CountRow[]>(
      `
        SELECT COUNT(*) AS total
        FROM notifications AS notification
        ${whereClause}
      `,
      parameters,
    )

  const total = Number(
    countRows[0]?.total ?? 0,
  )

  const [unreadRows] =
    await databasePool.execute<CountRow[]>(
      `
        SELECT COUNT(*) AS total
        FROM notifications
        WHERE user_id = ?
          AND is_read = 0
      `,
      [currentUserId],
    )

  const unreadCount = Number(
    unreadRows[0]?.total ?? 0,
  )

  const offset =
    (filters.page - 1) * filters.limit

  const [rows] =
    await databasePool.execute<
      NotificationRow[]
    >(
      `
        SELECT
          notification.id,
          notification.notification_type
            AS notificationType,
          notification.title,
          notification.message,
          notification.related_entity_type
            AS relatedEntityType,
          notification.related_entity_id
            AS relatedEntityId,
          notification.is_read AS isRead,
          notification.read_at AS readAt,
          notification.created_at AS createdAt

        FROM notifications AS notification

        ${whereClause}

        ORDER BY
          notification.is_read ASC,
          notification.created_at DESC

        LIMIT ?
        OFFSET ?
      `,
      [
        ...parameters,
        filters.limit,
        offset,
      ],
    )

  const notifications = rows.map(
    (row) => ({
      id: row.id,
      notificationType:
        row.notificationType,
      title: row.title,
      message: row.message,

      relatedEntity:
        row.relatedEntityType === null ||
        row.relatedEntityId === null
          ? null
          : {
              type:
                row.relatedEntityType,
              id: row.relatedEntityId,
            },

      isRead: Boolean(row.isRead),
      readAt: row.readAt,
      createdAt: row.createdAt,
    }),
  )

  const totalPages =
    total === 0
      ? 0
      : Math.ceil(
          total / filters.limit,
        )

  return {
    notifications,
    unreadCount,
    pagination: {
      page: filters.page,
      limit: filters.limit,
      total,
      totalPages,
      hasPreviousPage:
        filters.page > 1,
      hasNextPage:
        filters.page < totalPages,
    },
  }
}