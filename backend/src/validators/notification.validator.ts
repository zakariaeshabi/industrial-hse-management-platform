import { z } from 'zod'

export const listNotificationsQuerySchema = z
  .object({
    page: z.coerce
      .number()
      .int()
      .positive()
      .default(1),

    limit: z.coerce
      .number()
      .int()
      .min(1)
      .max(100)
      .default(20),

    status: z
      .enum([
        'all',
        'unread',
        'read',
      ])
      .default('all'),

    notificationType: z
      .enum([
        'all',
        'INFO',
        'INSPECTION',
        'INCIDENT',
        'NON_CONFORMITY',
        'ACTION_DUE',
        'SYSTEM',
      ])
      .default('all'),
  })
  .strict()

export type ListNotificationsQuery = z.infer<
  typeof listNotificationsQuerySchema
>

export const notificationIdParamsSchema = z
  .object({
    notificationId: z.coerce
      .number()
      .int()
      .positive(),
  })
  .strict()

export type NotificationIdParams = z.infer<
  typeof notificationIdParamsSchema
>