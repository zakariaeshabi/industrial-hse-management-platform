import type {
  ResultSetHeader,
  RowDataPacket,
} from 'mysql2'

import { databasePool } from '../config/database'
import { AppError } from '../middlewares/errorHandler'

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

export async function markNotificationAsRead(
  notificationId: number,
  currentUserId: number,
): Promise<Record<string, unknown>> {
  const [notificationRows] =
    await databasePool.execute<
      NotificationRow[]
    >(
      `
        SELECT
          id,
          notification_type
            AS notificationType,
          title,
          message,
          related_entity_type
            AS relatedEntityType,
          related_entity_id
            AS relatedEntityId,
          is_read AS isRead,
          read_at AS readAt,
          created_at AS createdAt
        FROM notifications
        WHERE id = ?
          AND user_id = ?
        LIMIT 1
      `,
      [
        notificationId,
        currentUserId,
      ],
    )

  const notification =
    notificationRows[0]

  if (!notification) {
    throw new AppError(
      404,
      'Notification introuvable.',
      'NOTIFICATION_NOT_FOUND',
    )
  }

  if (!notification.isRead) {
    await databasePool.execute(
      `
        UPDATE notifications
        SET
          is_read = 1,
          read_at = CURRENT_TIMESTAMP
        WHERE id = ?
          AND user_id = ?
          AND is_read = 0
      `,
      [
        notificationId,
        currentUserId,
      ],
    )
  }

  const [updatedRows] =
    await databasePool.execute<
      NotificationRow[]
    >(
      `
        SELECT
          id,
          notification_type
            AS notificationType,
          title,
          message,
          related_entity_type
            AS relatedEntityType,
          related_entity_id
            AS relatedEntityId,
          is_read AS isRead,
          read_at AS readAt,
          created_at AS createdAt
        FROM notifications
        WHERE id = ?
          AND user_id = ?
        LIMIT 1
      `,
      [
        notificationId,
        currentUserId,
      ],
    )

  const updatedNotification =
    updatedRows[0]

  if (!updatedNotification) {
    throw new AppError(
      404,
      'Notification introuvable.',
      'NOTIFICATION_NOT_FOUND',
    )
  }

  return {
    id: updatedNotification.id,
    notificationType:
      updatedNotification.notificationType,
    title: updatedNotification.title,
    message: updatedNotification.message,

    relatedEntity:
      updatedNotification
        .relatedEntityType === null ||
      updatedNotification
        .relatedEntityId === null
        ? null
        : {
            type:
              updatedNotification
                .relatedEntityType,
            id:
              updatedNotification
                .relatedEntityId,
          },

    isRead: Boolean(
      updatedNotification.isRead,
    ),
    readAt: updatedNotification.readAt,
    createdAt:
      updatedNotification.createdAt,
  }
}

export async function markAllNotificationsAsRead(
  currentUserId: number,
): Promise<{
  updatedCount: number
  unreadCount: number
}> {
  const [result] =
    await databasePool.execute<ResultSetHeader>(
      `
        UPDATE notifications
        SET
          is_read = 1,
          read_at = CURRENT_TIMESTAMP
        WHERE user_id = ?
          AND is_read = 0
      `,
      [currentUserId],
    )

  return {
    updatedCount: result.affectedRows,
    unreadCount: 0,
  }
}