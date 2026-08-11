export type NotificationStatusFilter =
  | 'all'
  | 'unread'
  | 'read'

export interface NotificationItem {
  id: number
  notificationType: string
  title: string
  message: string
  relatedEntityType: string | null
  relatedEntityId: number | null
  isRead: boolean
  readAt: string | null
  createdAt: string
}

export interface NotificationPagination {
  page: number
  limit: number
  total: number
  totalPages: number
  hasPreviousPage: boolean
  hasNextPage: boolean
}

export interface NotificationListResult {
  notifications: NotificationItem[]
  unreadCount: number
  pagination: NotificationPagination
}

export interface NotificationFilters {
  page: number
  limit: number
  status: NotificationStatusFilter
}