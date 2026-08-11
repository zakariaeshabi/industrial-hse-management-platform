import {
  Bell,
  Check,
  CheckCheck,
  ChevronLeft,
  ChevronRight,
  Inbox,
  RefreshCw,
} from 'lucide-react'
import {
  useEffect,
  useState,
} from 'react'
import { useNavigate } from 'react-router'

import {
  fetchNotifications,
  markAllNotificationsAsRead,
  markNotificationAsRead,
} from '../services/notification.service'
import { getApiErrorMessage } from '../services/auth.service'
import type {
  NotificationItem,
  NotificationPagination,
  NotificationStatusFilter,
} from '../types/notification'

import './NotificationsPage.css'

const emptyPagination: NotificationPagination = {
  page: 1,
  limit: 10,
  total: 0,
  totalPages: 0,
  hasPreviousPage: false,
  hasNextPage: false,
}

function formatDate(value: string): string {
  return new Intl.DateTimeFormat('fr-FR', {
    day: '2-digit',
    month: 'long',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(new Date(value))
}

function getRelatedPath(
  notification: NotificationItem,
): string | null {
  if (!notification.relatedEntityId) {
    return null
  }

  switch (notification.relatedEntityType) {
    case 'INSPECTION':
      return `/inspections/${notification.relatedEntityId}`

    case 'INCIDENT':
      return `/incidents/${notification.relatedEntityId}`

    case 'NON_CONFORMITY':
      return `/non-conformities/${notification.relatedEntityId}`

    case 'CORRECTIVE_ACTION':
      return `/corrective-actions/${notification.relatedEntityId}`

    default:
      return null
  }
}

export function NotificationsPage() {
  const navigate = useNavigate()

  const [notifications, setNotifications] =
    useState<NotificationItem[]>([])

  const [pagination, setPagination] =
    useState<NotificationPagination>(
      emptyPagination,
    )

  const [unreadCount, setUnreadCount] =
    useState(0)

  const [status, setStatus] =
    useState<NotificationStatusFilter>('all')

  const [page, setPage] = useState(1)
  const [reloadKey, setReloadKey] = useState(0)
  const [isLoading, setIsLoading] = useState(true)

  const [processingId, setProcessingId] =
    useState<number | null>(null)

  const [isReadingAll, setIsReadingAll] =
    useState(false)

  const [errorMessage, setErrorMessage] =
    useState<string | null>(null)

  useEffect(() => {
    let isCancelled = false

    fetchNotifications({
      page,
      limit: 10,
      status,
    })
      .then((result) => {
        if (isCancelled) return

        setNotifications(result.notifications)
        setPagination(result.pagination)
        setUnreadCount(result.unreadCount)
        setErrorMessage(null)
      })
      .catch((error: unknown) => {
        if (isCancelled) return

        setErrorMessage(
          getApiErrorMessage(
            error,
            'Impossible de charger les notifications.',
          ),
        )
      })
      .finally(() => {
        if (!isCancelled) {
          setIsLoading(false)
        }
      })

    return () => {
      isCancelled = true
    }
  }, [page, reloadKey, status])

  const reload = () => {
    setIsLoading(true)
    setErrorMessage(null)
    setReloadKey((value) => value + 1)
  }

  const changeStatus = (
    nextStatus: NotificationStatusFilter,
  ) => {
    if (nextStatus === status) return

    setIsLoading(true)
    setErrorMessage(null)
    setPage(1)
    setStatus(nextStatus)
  }

  const markOneAsRead = async (
    notification: NotificationItem,
  ): Promise<boolean> => {
    if (notification.isRead) {
      return true
    }

    setProcessingId(notification.id)
    setErrorMessage(null)

    try {
      await markNotificationAsRead(
        notification.id,
      )

      setNotifications((current) =>
        current.map((item) =>
          item.id === notification.id
            ? {
                ...item,
                isRead: true,
                readAt: new Date().toISOString(),
              }
            : item,
        ),
      )

      setUnreadCount((current) =>
        Math.max(0, current - 1),
      )

      return true
    } catch (error: unknown) {
      setErrorMessage(
        getApiErrorMessage(
          error,
          'Impossible de marquer la notification comme lue.',
        ),
      )

      return false
    } finally {
      setProcessingId(null)
    }
  }

  const handleOpenNotification = async (
    notification: NotificationItem,
  ) => {
    const relatedPath =
      getRelatedPath(notification)

    if (!relatedPath) return

    const canOpen =
      await markOneAsRead(notification)

    if (canOpen) {
      navigate(relatedPath)
    }
  }

  const handleReadAll = async () => {
    setIsReadingAll(true)
    setErrorMessage(null)

    try {
      await markAllNotificationsAsRead()

      setNotifications((current) =>
        current.map((notification) => ({
          ...notification,
          isRead: true,
          readAt:
            notification.readAt ??
            new Date().toISOString(),
        })),
      )

      setUnreadCount(0)
    } catch (error: unknown) {
      setErrorMessage(
        getApiErrorMessage(
          error,
          'Impossible de marquer toutes les notifications comme lues.',
        ),
      )
    } finally {
      setIsReadingAll(false)
    }
  }

  const changePage = (nextPage: number) => {
    setIsLoading(true)
    setErrorMessage(null)
    setPage(nextPage)
  }

  return (
    <main className="notifications-page">
      <header className="notifications-page__header">
        <div>
          <p className="notifications-page__eyebrow">
            Communication HSE
          </p>

          <h1>Centre de notifications</h1>

          <p>
            Consultez les alertes et les activités qui
            nécessitent votre attention.
          </p>
        </div>

        <div className="notifications-page__header-actions">
          <button
            className="secondary-button"
            type="button"
            onClick={reload}
            disabled={isLoading}
          >
            <RefreshCw
              size={18}
              aria-hidden="true"
            />
            Actualiser
          </button>

          <button
            className="primary-button"
            type="button"
            onClick={() => {
              void handleReadAll()
            }}
            disabled={
              unreadCount === 0 ||
              isReadingAll
            }
          >
            <CheckCheck
              size={18}
              aria-hidden="true"
            />
            Tout marquer comme lu
          </button>
        </div>
      </header>

      <section className="notifications-summary">
        <div className="notifications-summary__icon">
          <Bell
            size={25}
            aria-hidden="true"
          />
        </div>

        <div>
          <strong>{unreadCount}</strong>
          <span>
            notification(s) non lue(s)
          </span>
        </div>
      </section>

      <section className="notifications-panel">
        <div className="notifications-panel__toolbar">
          <div
            className="notifications-filters"
            aria-label="Filtrer les notifications"
          >
            {(
              [
                ['all', 'Toutes'],
                ['unread', 'Non lues'],
                ['read', 'Lues'],
              ] as const
            ).map(([value, label]) => (
              <button
                className={
                  status === value
                    ? 'notifications-filter notifications-filter--active'
                    : 'notifications-filter'
                }
                key={value}
                type="button"
                onClick={() =>
                  changeStatus(value)
                }
              >
                {label}
              </button>
            ))}
          </div>

          <span>
            {pagination.total} notification(s)
          </span>
        </div>

        {errorMessage && (
          <div className="notifications-error">
            {errorMessage}
          </div>
        )}

        {isLoading ? (
          <div className="notifications-state">
            <RefreshCw
              className="notifications-state__spinner"
              size={30}
              aria-hidden="true"
            />
            <p>Chargement des notifications...</p>
          </div>
        ) : notifications.length === 0 ? (
          <div className="notifications-state">
            <Inbox
              size={42}
              aria-hidden="true"
            />

            <h2>Aucune notification</h2>

            <p>
              Aucune notification ne correspond au
              filtre sélectionné.
            </p>
          </div>
        ) : (
          <div className="notifications-list">
            {notifications.map((notification) => {
              const relatedPath =
                getRelatedPath(notification)

              return (
                <article
                  className={
                    notification.isRead
                      ? 'notification-card'
                      : 'notification-card notification-card--unread'
                  }
                  key={notification.id}
                >
                  <div className="notification-card__icon">
                    <Bell
                      size={21}
                      aria-hidden="true"
                    />
                  </div>

                  <div className="notification-card__content">
                    <div className="notification-card__meta">
                      <span>
                        {notification.notificationType
                          .replaceAll('_', ' ')}
                      </span>

                      <time>
                        {formatDate(
                          notification.createdAt,
                        )}
                      </time>
                    </div>

                    <h2>{notification.title}</h2>
                    <p>{notification.message}</p>
                  </div>

                  <div className="notification-card__actions">
                    {!notification.isRead && (
                      <button
                        type="button"
                        disabled={
                          processingId ===
                          notification.id
                        }
                        onClick={() => {
                          void markOneAsRead(
                            notification,
                          )
                        }}
                      >
                        <Check
                          size={17}
                          aria-hidden="true"
                        />
                        Marquer comme lue
                      </button>
                    )}

                    {relatedPath && (
                      <button
                        className="notification-card__open"
                        type="button"
                        disabled={
                          processingId ===
                          notification.id
                        }
                        onClick={() => {
                          void handleOpenNotification(
                            notification,
                          )
                        }}
                      >
                        Consulter
                      </button>
                    )}
                  </div>
                </article>
              )
            })}
          </div>
        )}

        <footer className="notifications-pagination">
          <span>
            Page {pagination.page} sur{' '}
            {Math.max(1, pagination.totalPages)}
          </span>

          <div>
            <button
              type="button"
              disabled={
                !pagination.hasPreviousPage ||
                isLoading
              }
              onClick={() =>
                changePage(page - 1)
              }
            >
              <ChevronLeft
                size={18}
                aria-hidden="true"
              />
              Précédente
            </button>

            <button
              type="button"
              disabled={
                !pagination.hasNextPage ||
                isLoading
              }
              onClick={() =>
                changePage(page + 1)
              }
            >
              Suivante
              <ChevronRight
                size={18}
                aria-hidden="true"
              />
            </button>
          </div>
        </footer>
      </section>
    </main>
  )
}