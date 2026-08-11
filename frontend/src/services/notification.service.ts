import { api } from './api'

import type { ApiResponse } from '../types/auth'
import type {
  NotificationFilters,
  NotificationListResult,
} from '../types/notification'

export async function fetchNotifications(
  filters: NotificationFilters,
): Promise<NotificationListResult> {
  const response = await api.get<
    ApiResponse<NotificationListResult>
  >('/notifications', {
    params: filters,
  })

  return response.data.data
}

export async function markNotificationAsRead(
  notificationId: number,
): Promise<void> {
  await api.patch(
    `/notifications/${notificationId}/read`,
  )
}

export async function markAllNotificationsAsRead():
  Promise<void> {
  await api.patch('/notifications/read-all')
}