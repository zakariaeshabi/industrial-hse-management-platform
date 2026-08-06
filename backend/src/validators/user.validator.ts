import { z } from 'zod'

export const listUsersQuerySchema = z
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

    search: z
      .string()
      .trim()
      .max(100)
      .optional(),

    status: z
      .enum(['all', 'active', 'inactive'])
      .default('all'),

    role: z
      .string()
      .trim()
      .min(1)
      .max(50)
      .optional(),
  })
  .strict()

export type ListUsersQuery = z.infer<
  typeof listUsersQuerySchema
>