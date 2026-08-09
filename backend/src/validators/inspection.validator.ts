import { z } from 'zod'

export const createInspectionSchema = z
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

    title: z
      .string()
      .trim()
      .min(3, 'Le titre est obligatoire.')
      .max(200, 'Le titre est trop long.'),

    description: z
      .string()
      .trim()
      .max(5000, 'La description est trop longue.')
      .optional(),

    checklistId: z.coerce
      .number()
      .int()
      .positive(),

    siteId: z.coerce
      .number()
      .int()
      .positive(),

    area: z
      .string()
      .trim()
      .max(150, 'La zone est trop longue.')
      .optional(),

    scheduledAt: z
      .string()
      .datetime({
        offset: true,
        message:
          'La date de planification est invalide.',
      })
      .refine(
        (value) =>
          new Date(value).getTime() > Date.now(),
        'La date doit être située dans le futur.',
      ),

    inspectorId: z.coerce
      .number()
      .int()
      .positive(),
  })
  .strict()

export type CreateInspectionBody = z.infer<
  typeof createInspectionSchema
>

export const listInspectionsQuerySchema = z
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
        'COMPLETED',
        'CANCELLED',
      ])
      .default('all'),

    siteId: z.coerce
      .number()
      .int()
      .positive()
      .optional(),

    inspectorId: z.coerce
      .number()
      .int()
      .positive()
      .optional(),
  })
  .strict()

export type ListInspectionsQuery = z.infer<
  typeof listInspectionsQuerySchema
>

export const inspectionIdParamsSchema = z
  .object({
    inspectionId: z.coerce
      .number()
      .int()
      .positive(),
  })
  .strict()

export type InspectionIdParams = z.infer<
  typeof inspectionIdParamsSchema
>