import { z } from 'zod'

const dueDateSchema = z
  .string()
  .trim()
  .regex(
    /^\d{4}-\d{2}-\d{2}$/,
    'La date d’échéance doit utiliser le format AAAA-MM-JJ.',
  )
  .refine((value) => {
    const date = new Date(`${value}T00:00:00.000Z`)

    return (
      !Number.isNaN(date.getTime()) &&
      date.toISOString().slice(0, 10) === value
    )
  }, 'La date d’échéance est invalide.')
  .refine((value) => {
    const endOfDueDate = new Date(
      `${value}T23:59:59.999Z`,
    )

    return endOfDueDate.getTime() >= Date.now()
  }, 'La date d’échéance ne peut pas être passée.')

export const createCorrectiveActionSchema = z
  .object({
    reference: z
      .string()
      .trim()
      .min(3, 'La référence est obligatoire.')
      .max(50, 'La référence est trop longue.')
      .regex(
        /^[A-Za-z0-9-]+$/,
        'La référence contient des caractères invalides.',
      )
      .transform((value) => value.toUpperCase()),

    nonConformityId: z.coerce
      .number()
      .int()
      .positive(),

    title: z
      .string()
      .trim()
      .min(3, 'Le titre est obligatoire.')
      .max(200, 'Le titre est trop long.'),

    description: z
      .string()
      .trim()
      .min(
        5,
        'La description doit contenir au moins 5 caractères.',
      )
      .max(
        10000,
        'La description est trop longue.',
      ),

    priority: z
      .enum([
        'LOW',
        'MEDIUM',
        'HIGH',
        'CRITICAL',
      ])
      .default('MEDIUM'),

    responsibleId: z.coerce
      .number()
      .int()
      .positive(),

    dueDate: dueDateSchema,
  })
  .strict()

export type CreateCorrectiveActionBody = z.infer<
  typeof createCorrectiveActionSchema
>

export const listCorrectiveActionsQuerySchema = z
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
      .enum([
        'all',
        'PLANNED',
        'IN_PROGRESS',
        'PENDING_VERIFICATION',
        'COMPLETED',
        'CANCELLED',
      ])
      .default('all'),

    priority: z
      .enum([
        'all',
        'LOW',
        'MEDIUM',
        'HIGH',
        'CRITICAL',
      ])
      .default('all'),

    overdue: z
      .enum([
        'all',
        'yes',
        'no',
      ])
      .default('all'),

    nonConformityId: z.coerce
      .number()
      .int()
      .positive()
      .optional(),

    responsibleId: z.coerce
      .number()
      .int()
      .positive()
      .optional(),
  })
  .strict()

export type ListCorrectiveActionsQuery = z.infer<
  typeof listCorrectiveActionsQuerySchema
>

export const correctiveActionIdParamsSchema = z
  .object({
    correctiveActionId: z.coerce
      .number()
      .int()
      .positive(),
  })
  .strict()

export type CorrectiveActionIdParams = z.infer<
  typeof correctiveActionIdParamsSchema
>

export const updateCorrectiveActionProgressSchema = z
  .object({
    progressPercent: z.coerce
      .number()
      .int()
      .min(
        1,
        'La progression doit être supérieure à 0.',
      )
      .max(
        100,
        'La progression ne peut pas dépasser 100.',
      ),

    completionNotes: z
      .string()
      .trim()
      .max(
        10000,
        'Les notes de réalisation sont trop longues.',
      )
      .optional(),
  })
  .strict()
  .superRefine((data, context) => {
    if (
      data.progressPercent === 100 &&
      (!data.completionNotes ||
        data.completionNotes.length < 5)
    ) {
      context.addIssue({
        code: 'custom',
        path: ['completionNotes'],
        message:
          'Les notes de réalisation sont obligatoires lorsque la progression atteint 100 %.',
      })
    }
  })

export type UpdateCorrectiveActionProgressBody =
  z.infer<
    typeof updateCorrectiveActionProgressSchema
  >